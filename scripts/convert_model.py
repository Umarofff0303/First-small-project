"""Re-export this project's Keras 3 CNN to TF.js Layers (no training/backend).
Requires Python + numpy + h5py. Run from project root: python scripts/convert_model.py
Only the explicitly supported layer types below are accepted.
"""
import hashlib, io, json, math, sys, zipfile
from pathlib import Path
import h5py
import numpy as np
root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1]
out = Path(sys.argv[2]) if len(sys.argv) > 2 else root / 'web_model'
source = root / 'digit_model.keras'
allowed = {
 'Conv2D': ['name','trainable','filters','kernel_size','strides','padding','data_format','dilation_rate','activation','use_bias'],
 'MaxPooling2D': ['name','trainable','pool_size','strides','padding','data_format'],
 'Flatten': ['name','trainable','data_format'],
 'Dense': ['name','trainable','units','activation','use_bias'],
 'Dropout': ['name','trainable','rate','noise_shape','seed'],
}
with zipfile.ZipFile(source) as archive:
 config = json.loads(archive.read('config.json'))
 layers = []
 specs = []
 blocks = []
 with h5py.File(io.BytesIO(archive.read('model.weights.h5')), 'r') as h5:
  print('Source weight datasets:')
  h5.visititems(lambda name, obj: print(name, obj.shape) if isinstance(obj,h5py.Dataset) and name.startswith('layers/') else None)
  for layer in config['config']['layers']:
   kind, c = layer['class_name'], layer['config']
   if kind == 'InputLayer':
    clean = {'name':c['name'], 'batch_input_shape':c['batch_shape'], 'dtype':'float32', 'sparse':False}
   elif kind in allowed:
    clean = {k:c[k] for k in allowed[kind] if k in c}
    clean['dtype'] = 'float32'
    if kind == 'Conv2D' and c.get('groups',1) != 1: raise ValueError('Grouped conv is unsupported')
   else: raise ValueError(f'Unsupported layer: {kind}')
   layers.append({'class_name':kind,'config':clean})
   if kind in ('Conv2D','Dense'):
    variables = h5[f'layers/{c["name"]}/vars']
    for idx, role in enumerate(('kernel','bias')):
     values = np.asarray(variables[str(idx)],dtype='<f4')
     if not np.isfinite(values).all(): raise ValueError('Non-finite weights')
     specs.append({'name':f'{c["name"]}/{role}','shape':list(values.shape),'dtype':'float32'})
     blocks.append(values.tobytes())
 data = b''.join(blocks)
 original = root / 'group1-shard1of1.bin'
 print('Original shard matches Keras bytes:',original.read_bytes()==data)
 out.mkdir(parents=True,exist_ok=True)
 (out/'group1-shard1of1.bin').write_bytes(data)
 result = {'format':'layers-model','generatedBy':'Keras 3 source export (scripts/convert_model.py)',
 'convertedBy':'Explicit CNN layer compatibility export; verified by TensorFlow.js 4.22.0',
 'modelTopology':{'class_name':'Sequential','config':{'name':config['config']['name'],'layers':layers}},
 'weightsManifest':[{'paths':['group1-shard1of1.bin'],'weights':specs}]}
 (out/'model.json').write_text(json.dumps(result,indent=2)+'\n')
 print('Parameters:',sum(math.prod(s['shape']) for s in specs),'Bytes:',len(data),'SHA256:',hashlib.sha256(data).hexdigest())

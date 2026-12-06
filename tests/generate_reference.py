"""Reference CNN forward pass using NumPy, independently of TensorFlow.js.
Download t10k-images-idx3-ubyte.gz and t10k-labels-idx1-ubyte.gz from
https://storage.googleapis.com/cvdf-datasets/mnist/ into a scratch directory.
Run: python tests/generate_reference.py /path/to/scratch
Requires numpy and h5py. This is a test utility, not a backend.
"""
import gzip,json,io,zipfile
from pathlib import Path
import numpy as np
import h5py
import sys
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parent
project=Path(__file__).resolve().parents[1]
images=np.frombuffer(gzip.decompress((root/'test-images.gz').read_bytes()),np.uint8,offset=16).reshape(-1,28,28)
labels=np.frombuffer(gzip.decompress((root/'test-labels.gz').read_bytes()),np.uint8,offset=8)
with zipfile.ZipFile(project/'digit_model.keras') as z:
 with h5py.File(io.BytesIO(z.read('model.weights.h5')),'r') as h:
  w={name:[np.array(h[f'layers/{name}/vars/{i}']) for i in (0,1)] for name in ['conv2d','conv2d_1','dense','dense_1']}
def conv(x,name):
 k,b=w[name]
 windows=np.lib.stride_tricks.sliding_window_view(x,(3,3),axis=(0,1))
 return np.maximum(np.einsum('hwcij,ijco->hwo',windows,k,optimize=True)+b,0)
def pool(x):
 n,m,c=x.shape; n-=n%2;m-=m%2
 return x[:n,:m].reshape(n//2,2,m//2,2,c).max(axis=(1,3))
def predict(x):
 x=pool(conv(x[...,None].astype('float32')/255,'conv2d'))
 x=pool(conv(x,'conv2d_1')).reshape(-1)
 x=np.maximum(x@w['dense'][0]+w['dense'][1],0)
 x=x@w['dense_1'][0]+w['dense_1'][1];x=np.exp(x-x.max());return (x/x.sum()).tolist()
fixtures=[]
for i in range(100):
 fixtures.append({'label':int(labels[i]),'pixels':images[i].reshape(-1).tolist(),'reference':predict(images[i])})
(project/'tests/mnist-samples.json').write_text(json.dumps(fixtures,separators=(',',':')))
print('Independent NumPy reference accuracy:',sum(np.argmax(f['reference'])==f['label'] for f in fixtures),'/100')

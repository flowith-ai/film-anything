"""Recreate the curve from MAST Kepler data. Run inside film/ with numpy and astropy."""
from astropy.io import fits
import numpy as np,json
f=fits.getdata('source/kepler.fits',1)
t=np.asarray(f['TIME'],float);y=np.asarray(f['PDCSAP_FLUX'],float);q=np.asarray(f['SAP_QUALITY'])
ok=np.isfinite(t)&np.isfinite(y)&(y>0)&(q==0)
t=t[ok];y=y[ok]/np.median(y[ok]);epoch=144.9989
keep=abs(t-epoch)<4.7
a=np.c_[t[keep]-epoch,y[keep]].round(8)
assert np.min(a[:,1])>.984 and np.max(a[:,1])<1.002
json.dump(a.tolist(),open('source/lightcurve.json','w'))

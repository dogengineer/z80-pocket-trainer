import numpy as np, sys
d=np.loadtxt(sys.argv[1]); t,osc,xin=d[:,0],d[:,1],d[:,3]
m=t>t[-1]-20e-6
# Schmitt HCT14: VT+=1.6 VT-=1.0 (tipici)
o=[]; st=0
for v in osc[m]:
    if st==0 and v>1.6: st=1
    elif st==1 and v<1.0: st=0
    o.append(st)
o=np.array(o); tt=t[m]
up=tt[1:][(o[:-1]==0)&(o[1:]==1)]; dn=tt[1:][(o[:-1]==1)&(o[1:]==0)]
T=np.mean(np.diff(up)); 
hi=np.mean([ (dn[dn>u][0]-u) for u in up[:-1]])
print(f"freq {1/T/1e6:.5f} MHz, duty uscita 74HCT14 (= CLK Z80): {hi/T*100:.1f}% alto")
# start-up: first time osc crosses below 1.0
i=np.argmax(osc<1.0); print(f"primo fronte valido per il 74HCT14 dopo {t[i]*1e3:.2f} ms")

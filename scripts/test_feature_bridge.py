from pathlib import Path
import sys
import numpy as np,pandas as pd
from feature_bridge import schema,aggregate,anchor_check
ref=Path(sys.argv[1])
cols,bases=schema(ref)
assert len(cols)==520 and len(bases)==260
# Artificial frames only, not extracted audio. Use two rows to check exact aggregation math.
a=pd.DataFrame([np.arange(260),np.arange(260)+2],columns=bases)
x=aggregate(a,cols,bases,ddof=0)
assert x.shape==(1,520) and list(x.columns)==cols
assert all(x[b+'__mean_over_time'].iloc[0]==i+1 and x[b+'__std_over_time'].iloc[0]==1 for i,b in enumerate(bases))
assert np.isclose(aggregate(a,cols,bases,ddof=1)[bases[0]+'__std_over_time'].iloc[0],np.sqrt(2))
assert x.equals(aggregate(a[bases[::-1]],cols,bases,ddof=0))
for bad in (a.drop(columns=bases[0]),a.assign(extra=1),a.iloc[:1],a.assign(**{bases[0]:np.nan}),pd.concat([a,a[[bases[0]]]],axis=1)):
    try:aggregate(bad,cols,bases,ddof=0)
    except ValueError:pass
    else:raise AssertionError('Invalid input accepted')
print('PASS: exact 520-column schema, 520 aggregation values, ddof, reordered inputs, 5 invalid input cases')

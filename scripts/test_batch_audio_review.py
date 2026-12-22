import tempfile, json, hashlib
from pathlib import Path
import numpy as np, soundfile as sf
from batch_audio_review import run
with tempfile.TemporaryDirectory() as d:
    root=Path(d); sr=16000;t=np.arange(sr*45)/sr
    tone=.12*np.sin(2*np.pi*220*t)*(.6+.4*np.sin(2*np.pi*2*t))+.05*np.sin(2*np.pi*440*t)
    for name,x in [('tone.wav',tone),('silence.wav',np.zeros_like(t)),('short.wav',tone[:sr])]:sf.write(root/name,x,sr)
    def row(i,name,**kw):return dict(id=i,file=name,sha256=hashlib.sha256((root/name).read_bytes()).hexdigest(),authorized=True,recording_verified=True,rights_evidence='Generated synthetic test only',recording_evidence='Generated synthetic test only',**kw)
    rows=[row('tone','tone.wav'),row('silence','silence.wav'),row('short','short.wav'),row('denied','tone.wav'),row('hash','tone.wav'),row('start','tone.wav',start_s=1),row('edition','tone.wav'),row('traversal','tone.wav')];rows[3]['authorized']=False;rows[4]['sha256']='0'*64;rows[6]['recording_verified']=False;rows[7]['file']='../tone.wav'
    manifest=root/'manifest.json';manifest.write_text(json.dumps(rows));result=run(manifest,root,root/'output.json'); rr=result['results']
    assert rr[0]['status'] in ('experimental_estimate','outside_reference_distribution'),rr[0]
    assert all(x['status']=='withheld' for x in rr[1:]),rr
    assert not any(x['automatic_ranking_allowed'] for x in rr)
    assert result['total']==8 and result['withheld']==7
    if rr[0]['ood']: assert rr[0]['emotion'] is None
    print(json.dumps(result,indent=2))

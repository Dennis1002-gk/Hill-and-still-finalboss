import unittest
import numpy as np
import pandas as pd
from scripts.train_emotion import train

class Tests(unittest.TestCase):
    def setUp(self):
        rng=np.random.default_rng(42)
        n=100
        x=rng.uniform(0,1,n)
        self.df=pd.DataFrame({'song_id':range(n),'recording_group':np.repeat(np.arange(20),5),'acoustic_x':x,'acoustic_z':rng.normal(size=n),'valence_mean':2+5*x,'arousal_mean':7-4*x})
    def test_training(self):
        r=train(self.df,['acoustic_x','acoustic_z'],'recording_group')
        self.assertEqual(r['rows'],100)
        self.assertEqual(r['train_groups']+r['test_groups'],20)
        self.assertLess(r['metrics'][r['selected_by_training_cv']]['holdout']['valence_mean']['mae'],r['metrics']['mean']['holdout']['valence_mean']['mae'])
    def test_leakage(self):
        with self.assertRaises(ValueError): train(self.df,['valence_mean'],'recording_group')
    def test_duplicate(self):
        self.df.loc[1,'song_id']=0
        with self.assertRaises(ValueError): train(self.df,['acoustic_x'],'recording_group')
    def test_bad_target(self):
        self.df.loc[1,'arousal_mean']=10
        with self.assertRaises(ValueError): train(self.df,['acoustic_x'],'recording_group')
    def test_missing_group(self):
        self.df.loc[1,'recording_group']=np.nan
        with self.assertRaises(ValueError): train(self.df,['acoustic_x'],'recording_group')
if __name__=='__main__': unittest.main()

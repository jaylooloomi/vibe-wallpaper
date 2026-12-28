import tempfile
import unittest
from pathlib import Path
from PIL import Image
from bench import hardware
from profile_scene import difference


class Tests(unittest.TestCase):
    def test_adapter(self):
        cards=[dict(id='0x00002484',driver='1',vendor='10DE')]
        gpu='ANGLE (NVIDIA, NVIDIA GeForce (0x00002484) Direct3D11 vs_5_0 ps_5_0, D3D11)'
        self.assertTrue(hardware(gpu,cards))
        for invalid in [gpu+' WARP',gpu+' SwiftShader',gpu.replace('2484','2490'),
                        gpu.replace('NVIDIA','Intel'),'Microsoft Basic Render Driver', '']:
            self.assertFalse(hardware(invalid,cards))

    def test_rgb_diff(self):
        with tempfile.TemporaryDirectory() as tmp:
            a,b=Path(tmp)/'a.png',Path(tmp)/'b.png'
            im=Image.new('RGB',(8,8))
            im.save(a)
            im.putpixel((1,2),(0,1,0))
            im.save(b)
            self.assertEqual(difference(a,b),dict(pixels=1,maxChannelDelta=1))
            self.assertEqual(difference(a,a)['pixels'],0)


class ReportTests(unittest.TestCase):
    def test_offline_report(self):
        from onepage import render, failed
        with tempfile.TemporaryDirectory() as tmp:
            folder=Path(tmp)
            failed(folder,'<script>error</script>')
            self.assertIn('&lt;script&gt;', (folder/'report.html').read_text(encoding='utf-8'))
            from onepage import STAGES
            results={}
            profiles={}
            for version in ('main','binary'):
                diff={}
                for frame in ('first','next'):
                    Image.new('RGB',(4,4)).save(folder/f'{version}-profile-{frame}.png')
                    diff[frame]={'pixels':0}
                profiles[version]=dict(browser='test',renderer='<unsafe>',commit='1234567',
                                       profile={'first':{'shadow':True}})
                results[version]=dict(median=3100,samples=[3100],quality=True,hardware=False,
                                      eligibleForReview=False,cacheOK=True,diff=diff,
                                      stages=dict.fromkeys([*STAGES,'firstComplete'],1234))
            render(folder,dict(results=results,diagnosticOnly=True,adapters=[],sameDevice=True),profiles)
            html=(folder/'report.html').read_text(encoding='utf-8')
            self.assertIn('僅供診斷',html)
            self.assertIn('&lt;unsafe&gt;',html)
            self.assertEqual(html.count('data:image/png'),1)

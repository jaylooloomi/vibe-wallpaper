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

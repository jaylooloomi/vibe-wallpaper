"""Launch the bundled benchmark without using a global Python environment."""
import os
from pathlib import Path
import sys
import traceback
from datetime import datetime

from onepage import failed


def run():
    root=Path(__file__).resolve().parent
    name=datetime.now().strftime('results-%Y%m%d-%H%M%S-%f')
    out=root/name
    try:
        out.mkdir()
    except OSError:
        out=Path(os.environ['LOCALAPPDATA'])/'VibeGpuBenchmark'/name
        out.mkdir(parents=True)
    report=out/'report.html'
    print('Output:',out,flush=True)
    try:
        from bench import main
        sys.argv=[sys.argv[0],str(root/'builds'),str(out)]
        main()
    except (Exception,SystemExit) as error:
        if not report.exists():
            traceback.print_exc()
            failed(out,error)
    print('Report:',report,flush=True)
    os.startfile(str(report))
    return 0 if (out/'summary.json').exists() else 1


if __name__=='__main__':
    sys.exit(run())

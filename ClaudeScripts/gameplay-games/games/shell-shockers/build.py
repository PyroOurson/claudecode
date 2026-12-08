import os, runpy, sys
sys.argv = [sys.argv[0], 'yolk-ops']
runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'krunker', 'build.py'), run_name='__main__')

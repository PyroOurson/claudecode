# claudecode

Everything lives on one branch, `mainbranch-claude-code`.

| Folder | Made by | Contents |
| --- | --- | --- |
| [`NaoiseGabi/`](NaoiseGabi/) | Naoise and Gabi | Our projects: Python games, solvers, art and the typing bot. See its README. |
| [`ClaudeScripts/`](ClaudeScripts/) | Claude | Everything Claude makes from scratch, one folder per project (list below). |
| `index.html` | Claude | The GitHub Pages hello page. It forwards to the gameplay website in [`ClaudeScripts/gameplay-games/built/`](ClaudeScripts/gameplay-games/built/). |

### Claude's projects (`ClaudeScripts/`)

| Project | What it is |
| --- | --- |
| [`acra/`](ClaudeScripts/acra/) | ACRA, a lizard-style quadruped robot: FreeCAD model, MuJoCo simulation, a walking policy trained with reinforcement learning and a real-time viewer. Its README has the download and run steps. |
| [`gameplay-games/`](ClaudeScripts/gameplay-games/) | The gameplay website (https://gameplaygames.web.app): one folder per game in `games/`, the portal in `website/`, the database in `database/`, the relay in `relay/`, tests, build tools and the built site in `built/`. |
| [`update.py`](ClaudeScripts/update.py) | Downloads the latest version of the whole repository (see below). |

## Get the latest version

From inside the `claudecode` folder:

```bash
python ClaudeScripts/update.py
```

It downloads only what changed and removes files that were deleted on GitHub. Your Snake high score and Wordello progress are stored in your home folder, so updating never erases them.

## The gameplay website

Everything about building, testing and publishing the site is in one file: [`ClaudeScripts/gameplay-games/deploy.txt`](ClaudeScripts/gameplay-games/deploy.txt). It is the only instruction file for the site.

bump: minor

**Projects can be kept as files in a folder on this PC.** In Chrome and Edge the Project panel has a second list under
the browser's, *Projects on this PC*: a folder chosen once (the File System Access API), where each project is one
`.json` file in the workspace format *Export ▸ Project file* writes, so the files can be backed up, put in git or a
synced folder, and imported anywhere. A project file put in the folder by hand is listed too; other files are left
alone. *+ New project here* makes one there, and a project's ⋯ has *Move to this PC* and *Move to this browser*,
for the one being worked on too. Edits are written into the file as they are made; the camera and settings are kept
beside it in the browser and written in with the next edit, Ctrl+S, or another project opened, so an orbit does not
rewrite the file every second. A file changed on the disk by anything else since the page read or wrote it is never
written over: the save is refused and said, and opening it again shows the disk's version. After a browser restart
the folder needs one click (*Allow*) before its projects are listed; the start line says so. Firefox and Safari have
no folder picker and show only the browser's list. A scene can be copied or moved into a project on this PC as into any other (Copy to project ▸ names it "(this PC)"). The autosave now logs a lasting refusal once instead of every
second.

**What to look at:** in the Project panel, *Choose a folder…*, pick an empty folder, then on the open project ⋯ ›
Move to this PC: a `.json` file with its name appears in the folder and the panel's line says *saved to
folder/file*. Edit something and look at the file's time. Restart the browser: the folder's projects wait for
*Allow*. Open the file in an editor, change a title, then edit in the page: the status bar refuses to write over it.

bump: minor

**Your library items can be kept as files on this PC.** In Chrome and Edge the Library panel has a line under its
filters: *New items in* this browser or *this PC*. The PC is the folder already chosen for *Projects on this PC* (or
chosen there and then): each item is one `.json` library file in its subfolder `library`, which *Import* reads
anywhere. *Move N from the browser* takes what you have across, and one item's own button moves it either way. An item
keeps its identity when it moves or is renamed. A library file put in the subfolder by hand is listed too, an exported
`library.json` with several items included; it shows when you come back to the page. Items on the disk are marked *this
PC*. After a browser restart the folder needs one click (*Allow*, in the Library or the Project panel) before they are
listed. If the file of an item you are editing was changed by something else meanwhile, Save does not write over it but
keeps yours beside it as a copy. Firefox and Safari have no folder picker and keep items in the browser as before.

Also fixed: renaming a project on this PC by its case only ("lamp" to "Lamp") would, read in the code, have deleted its
file on Windows and macOS, where the two names are one file. It now goes by way of a third name.

**What to look at:** in the Library, press *this PC*, then *Move N from the browser*, and look in the folder's `library`
subfolder. Keep a new item and rename it: its file follows. Restart the browser: *Allow* brings the items back. Then
rename a project on this PC by its case only and check its file is still there.

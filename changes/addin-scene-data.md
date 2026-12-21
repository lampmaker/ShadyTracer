bump: minor

**An add-in can keep its own data in the scene** (`st.scene`, docs/ADDINS.md). `st.scene.set(value)` keeps plain JSON
under `addins.<id>` in the scene shown, `st.scene.get()` reads it back, and `st.scene.onShown(fn)` says when another
scene is shown. The data is saved with the scene and goes wherever it goes: a project, an exported scene, a copy. An
optimiser's properties and targets, which name this scene's nodes, now travel with the scene instead of staying in
one browser. It is not an undo step, as a scene's script is not. The scene format's version is unchanged: a page that
predates this carries the data along unread.

**What to look at:** nothing changes on the page without an add-in that uses it. With one, save a project, reload,
and its data should be there; export the scene and load the file in another browser, and it should be there too.

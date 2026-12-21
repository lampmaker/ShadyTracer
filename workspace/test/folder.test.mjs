// node workspace/test/folder.test.mjs
//
// PROJECTS ON THIS PC (workspace/folder.js, 0.next), without a browser: a folder in memory standing in for the File System
// Access API's handle (the calls folder.js makes and no others). Each project a workspace file named for it, the
// folder's other files left alone; the session kept beside the file and the scenes written into it; a file changed on
// the disk never written over; rename, duplicate, delete, export; a library item kept out of the file; the browser's
// and the folder's projects as one list, a project moved either way (the one open here too, its lock and autosave
// following); the folder kept between visits, asked for, forgotten; a flush for a folder not reachable yet kept.
import * as M from '../../builder/model.js'
import * as P from '../../builder/project.js'
import { createProjectStore, memoryProjects } from '../store.js'
import { createFolderStore, createFolderPlace, combineStores, memoryKv, isFolderId, stemOf } from '../folder.js'
import { createAutosave, recover } from '../autosave.js'
import { createTabs } from '../tabs.js'
import { createSession } from '../session.js'

let pass = 0, fail = 0
const ok = (name, cond, extra = '') => {
    if (cond) pass++
    else { fail++; console.log(`FAIL  ${name}${extra ? '\n      ' + extra : ''}`) }
}
const eq = (name, got, want) => ok(name, JSON.stringify(got) === JSON.stringify(want), `got  ${JSON.stringify(got)}\n      want ${JSON.stringify(want)}`)
const throws = async (name, fn, re = null) => {
    try { await fn(); ok(name, false, 'did not throw') } catch (e) { ok(name, !re || re.test(e.message), e.message) }
}

let clock = 1000
const now = () => ++clock
const proj = (...titles) => P.createProject(titles.map(t => P.blankScene(t)))

/* A FOLDER IN MEMORY: what folder.js calls of a FileSystemDirectoryHandle and its files. A write lands on close, as a
   real writable's swap file does; every write moves the file's time. */
function memoryDir(name = 'Projects') {
    const files = new Map()
    const fileHandle = n => ({
        kind: 'file', name: n,
        getFile: async () => {
            const x = files.get(n)
            if (!x) throw new Error(`NotFoundError: ${n}`)
            return { name: n, lastModified: x.t, size: Buffer.byteLength(x.text), text: async () => x.text }
        },
        createWritable: async () => { let buf = ''; return { write: async s => { buf += s }, close: async () => { files.set(n, { text: buf, t: now() }) } } },
    })
    const dir = {
        kind: 'directory', name, files, perm: 'granted', grant: 'granted',
        async *values() { for (const n of [...files.keys()]) yield fileHandle(n) },
        getFileHandle: async (n, { create = false } = {}) => {
            if (!files.has(n)) { if (!create) throw new Error(`NotFoundError: ${n}`); files.set(n, { text: '', t: now() }) }
            return fileHandle(n)
        },
        removeEntry: async n => { if (!files.delete(n)) throw new Error(`NotFoundError: ${n}`) },
        queryPermission: async () => dir.perm,
        requestPermission: async () => (dir.perm = dir.grant),
        isSameEntry: async h => h === dir,
    }
    dir.put = (n, text) => files.set(n, { text, t: now() })
    dir.text = n => files.get(n)?.text ?? null
    return dir
}

// ---- ONE FOLDER ------------------------------------------------------------------------------------------------------
{
    const dir = memoryDir(), kv = memoryKv()
    const F = createFolderStore({ dir, kv, now })
    dir.put('notes.json', '{"hello": 1}')
    dir.put('a scene.json', M.serialize(P.blankScene('Loose')))
    dir.put('readme.txt', 'not json')
    dir.put('Handmade.json', P.serialize(proj('h1', 'h2')))
    eq('the folder\'s own files: a project file listed, a scene file, other JSON and text not', (await F.list()).map(m => [m.name, m.scenes, m.where]), [['Handmade', 2, 'folder']])

    const v = M.setView(P.blankScene('Lens'), { camera: { ...M.CAMERA_DEFAULTS, distance: 3 } })
    const m = await F.create({ name: 'Lamp: v2?', project: P.createProject([v, P.blankScene('Housing')]), session: { current: 's2', renderer: { values: { x: 1 } } } })
    ok('a new project: a file named for it, what Windows refuses in a name made _', m.file === 'Lamp_ v2_.json' && dir.text(m.file) !== null, m.file)
    ok('...its id a folder project\'s', isFolderId(m.id) && !isFolderId('p123'))
    let w = P.parse(dir.text(m.file)).workspace
    eq('...the file a workspace (File › Import reads it): its scenes, the scene worked on, each scene\'s view', [w.project.scenes.map(s => s.doc.title), w.current, w.project.scenes[0].doc.view.camera.distance], [['Lens', 'Housing'], 's2', 3])
    eq('...listed with its scenes\' titles', (await F.list()).find(x => x.id === m.id)?.titles, ['Lens', 'Housing'])

    // the session alone: beside the file, not in it
    const before = dir.text(m.file)
    await F.save(m.id, { session: { current: 's1', renderer: {}, views: { s1: { camera: { distance: 9 } } } } })
    ok('the camera moved: the file not written', dir.text(m.file) === before)
    let r = await F.read(m.id)
    eq('...but read back as moved', [r.workspace.current, r.workspace.project.scenes[0].doc.view.camera.distance], ['s1', 9])
    ok('Ctrl+S (settle): the camera into the file', await F.settle(m.id) && P.parse(dir.text(m.file)).workspace.project.scenes[0].doc.view.camera.distance === 9)
    ok('...once: nothing behind, nothing written', !(await F.settle(m.id)))
    // the scenes: into the file, with the session's views
    const p2 = r.workspace.project
    P.newScene(p2, 'Third')
    await F.save(m.id, { project: p2 })
    w = P.parse(dir.text(m.file)).workspace
    eq('the scenes changed: the file written, with the views and scene kept beside it', [w.project.scenes.length, w.current, w.project.scenes[0].doc.view.camera.distance], [3, 's1', 9])

    // a file changed by something else is not written over
    dir.put(m.file, dir.text(m.file).replace('"Third"', '"Edited elsewhere"'))
    const theirs = dir.text(m.file)
    await throws('a file changed on the disk since: the save refused, saying why', () => F.save(m.id, { project: p2 }), /changed on the disk/)
    ok('...the disk\'s version kept', dir.text(m.file) === theirs)
    r = await F.read(m.id)
    ok('...read again: the disk\'s version, the session beside it not laid over it', r.workspace.project.scenes.some(s => s.doc.title === 'Edited elsewhere'))
    await F.save(m.id, { project: r.workspace.project })
    ok('...and once read, saved to again', /Edited elsewhere/.test(dir.text(m.file)))

    // a library item being edited: not in the file
    const withItem = r.workspace.project
    const item = P.addScene(withItem, { ...P.blankScene('Item'), libraryItem: { id: 'x', from: 's1' } })
    await F.save(m.id, { project: withItem, session: { current: item.key } })
    w = P.parse(dir.text(m.file)).workspace
    ok('a library item being edited is not written to the file, and the scene worked on is the one it came from', !/libraryItem/.test(dir.text(m.file)) && w.current === 's1', w.current)

    // rename, duplicate, delete
    const tabsId = m.id
    const rn = await F.rename(m.id, 'Desk lamp')
    ok('renamed: the file under its new name, the old one gone, the id kept', rn.file === 'Desk lamp.json' && dir.text('Lamp_ v2_.json') === null && rn.id === tabsId)
    await F.save(rn.id, { project: (await F.read(rn.id)).workspace.project })
    ok('...and saved to without a conflict', /Desk lamp/.test(rn.file))
    const dn = await F.rename((await F.list()).find(x => x.name === 'Handmade').id, 'desk LAMP')
    eq('a name another file has, in another case, numbered', dn.name, 'desk LAMP 2')
    const dup = await F.duplicate(rn.id)
    ok('duplicate: a file beside it, another id', dup.name === 'Desk lamp copy' && dup.id !== rn.id && dir.text('Desk lamp copy.json') === dir.text('Desk lamp.json'))
    const t = await F.text(rn.id, { app: 'check' })
    ok('export: a workspace file', P.parse(t).workspace?.project.scenes.length === 3)
    await F.remove(dup.id)
    ok('delete: the file gone from the disk', dir.text('Desk lamp copy.json') === null && !(await F.list()).some(x => x.id === dup.id))
    await throws('an id that is not there says so', () => F.meta(dup.id), /renamed or removed/)
    // scenes added (the Project panel's Copy to project)
    const add = await F.addScenes(rn.id, [P.blankScene('Sent')])
    ok('a scene added: at the end of the file', P.parse(dir.text('Desk lamp.json')).workspace.project.scenes.at(-1).doc.title === 'Sent' && add.keys.length === 1)
    eq('stems: a trailing dot or space dropped, nothing left a name', [stemOf('a. '), stemOf('***'), stemOf('')], ['a', '_', 'Project'])
}

// ---- THE BROWSER'S AND THE FOLDER'S AS ONE --------------------------------------------------------------------------
{
    const dir = memoryDir('Work'), kv = memoryKv()
    const B = createProjectStore({ backend: memoryProjects(), now })
    let on = true
    const F = createFolderStore({ dir, kv, now })
    const S = combineStores({ browser: B, folder: () => on ? F : null })
    const b = await S.create({ name: 'In the browser', project: proj('b1') })
    const f = await S.create({ name: 'On the PC', project: proj('f1'), where: 'folder' })
    eq('one list, each marked where it is', (await S.list()).map(m => [m.name, m.where]).sort(), [['In the browser', 'browser'], ['On the PC', 'folder']])
    eq('the latest across both', (await S.latest()).id, f.id)
    await S.touch(b.id)
    eq('...the one opened last', (await S.latest()).id, b.id)
    on = false
    eq('no leave for the folder: only the browser\'s listed', (await S.list()).map(m => m.name), ['In the browser'])
    await throws('...and one of the folder\'s named says why', () => S.read(f.id), /allow it/)
    ok('...and is not reachable', !S.reachable(f.id) && S.reachable(b.id))
    on = true

    const moved = await S.move(b.id, 'folder')
    ok('moved to the folder: a file there, gone from the browser', moved.where === 'folder' && dir.text('In the browser.json') !== null && !(await B.list()).length)
    eq('...the same scenes', (await S.read(moved.id)).workspace.project.scenes.map(s => s.doc.title), ['b1'])
    const back = await S.move(moved.id, 'browser')
    ok('...and back: in the browser, the file gone', back.where === 'browser' && dir.text('In the browser.json') === null && (await B.list()).length === 1)
    dir.put('Broken.json', '{"format": "raytracer-workspace", "version": 1, "project": {"format": "raytracer-project", "scenes": [{"doc": {}}]}}')
    const broken = (await S.list()).find(m => m.name === 'Broken')
    await throws('one that cannot be read is not moved', () => S.move(broken.id, 'browser'))
    ok('...and stays', dir.text('Broken.json') !== null)
}

// ---- THE FOLDER CHOSEN -------------------------------------------------------------------------------------------------
{
    const kv = memoryKv()
    eq('no picker: no folder in this browser', await createFolderPlace({ kv, picker: undefined }).load(), 'unsupported')
    const d1 = memoryDir('First'), d2 = memoryDir('Second')
    let next = d1
    const F = createFolderPlace({ kv, picker: async () => next, now })
    eq('none chosen yet', [await F.load(), F.store], ['none', null])
    eq('chosen: its leave asked, and granted', [await F.choose(), F.name, !!F.store], ['granted', 'First', true])
    await F.store.create({ name: 'x', project: proj('x') })
    // the next visit: the handle kept, its leave as the browser has it
    d1.perm = 'prompt'
    const again = createFolderPlace({ kv, picker: async () => next, now })
    eq('the next visit: the folder kept, a click owed', [await again.load(), again.name, again.store], ['prompt', 'First', null])
    eq('...allowed by it', [await again.allow(), !!again.store], ['granted', true])
    d1.grant = 'denied'; d1.perm = 'prompt'
    eq('...or not', [await again.allow(), again.store], ['denied', null])
    d1.perm = 'granted'
    await again.refresh()
    ok('what was kept beside the files is kept while it is the same folder', (await kv.keys()).some(k => k.startsWith('file:')))
    next = d2
    await again.choose()
    ok('another folder: what was kept beside the first one\'s files forgotten', again.name === 'Second' && !(await kv.keys()).some(k => k.startsWith('file:')))
    eq('forgotten: no folder, its files on the disk', [await again.forget(), again.name, d2.files.size >= 0 && d1.files.size], ['none', null, 1])
}

// ---- THE SESSION: one open here moved -------------------------------------------------------------------------------
{
    const dir = memoryDir(), kv = memoryKv(), locks = fakeLocks()
    const F = createFolderStore({ dir, kv, now })
    const S = combineStores({ browser: createProjectStore({ backend: memoryProjects(), now }), folder: () => F })
    const state = { revision: 0, project: null, session: {} }
    const A = createAutosave({ store: S, read: () => state, now })
    const tabs = createTabs({ locks })
    const X = createSession({ store: S, tabs, autosave: A, firstVisit: async () => proj('Demo'),
        apply: async w => { state.project = w.project; state.revision++ } })
    const s = await X.start()
    state.project = s.workspace.project; state.session = { current: s.workspace.current }
    A.since()
    P.newScene(state.project, 'Unsaved'); state.revision++
    const m = await X.move(s.meta.id, 'folder')
    ok('the project open here moved to the folder: its unsaved edit with it', P.parse(dir.text(m.file)).workspace.project.scenes.some(x => x.doc.title === 'Unsaved'))
    ok('...worked on there: the autosave\'s target and this tab\'s lock the new id, the old let go', A.id === m.id && tabs.holds(m.id) && !tabs.holds(s.meta.id))
    P.newScene(state.project, 'After'); state.revision++
    await A.tick()
    ok('...its next edit saved into the file', /"After"/.test(dir.text(m.file)))
    const other = createTabs({ locks })
    await other.claim('pElsewhere')
    await throws('one another tab has is not moved', () => X.move('pElsewhere', 'folder'), /another tab/)
    const n = await X.create('Fresh', { where: 'folder' })
    ok('a new project in the folder, opened here', n.where === 'folder' && A.id === n.id && dir.text('Fresh.json') !== null)
}

// ---- A FLUSH FOR A FOLDER NOT REACHABLE YET --------------------------------------------------------------------------
{
    const local = new Map()
    const L = { getItem: k => local.get(k) ?? null, setItem: (k, v) => local.set(k, v), removeItem: k => local.delete(k) }
    L.setItem('raytracer.unsaved:fabc', '{"at": 99999999}')
    const S = combineStores({ browser: createProjectStore({ backend: memoryProjects(), now }), folder: () => null })
    ok('a page\'s flush for a folder project, the folder not allowed yet: kept for later', !(await recover(S, L, 'fabc')) && local.has('raytracer.unsaved:fabc'))
}

function fakeLocks() {
    const held = new Map()
    return {
        request: async (name, opts, cb) => {
            if (held.has(name)) return cb(null)
            let release
            const p = new Promise(r => { release = r })
            held.set(name, release)
            const r = cb({ name })
            await r
            held.delete(name)
        },
        query: async () => ({ held: [...held.keys()].map(name => ({ name })) }),
    }
}

console.log(fail ? `\n${fail} FAILED, ${pass} passed` : `${pass} assertions pass.`)
process.exit(fail ? 1 : 0)

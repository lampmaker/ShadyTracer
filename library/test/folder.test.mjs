// node library/test/folder.test.mjs
//
// THE USER'S LIBRARY ITEMS ON THIS PC (library/folder.js, 0.next), without a browser: a folder in memory standing in for
// the File System Access API's handle, its names one whatever their case, as on Windows and macOS. Each item a library
// file named for it in `library/`; files put there by hand read, others left alone; renamed (by its case only, too),
// changed and removed with its file; a file of several items written again with the others as they were; the browser's
// and the folder's items as one list, moved either way with their ids; nothing lost while the folder cannot be used; a
// change on the disk noticed, and one under an item being edited not written over (edit.js).
import * as M from '../../builder/model.js'
import * as P from '../../builder/project.js'
import { createLibrary, memoryBackend, FORMAT, VERSION } from '../store.js'
import { createFolderItems, folderItems, ITEMS_DIR } from '../folder.js'
import { installItemEditor } from '../edit.js'
import { createFolderPlace, createFolderStore, memoryKv } from '../../workspace/folder.js'

let pass = 0, fail = 0
const ok = (name, cond, extra = '') => {
    if (cond) pass++
    else { fail++; console.log(`FAIL  ${name}${extra ? '\n      ' + extra : ''}`) }
}
const eq = (name, got, want) => ok(name, JSON.stringify(got) === JSON.stringify(want), `got  ${JSON.stringify(got)}\n      want ${JSON.stringify(want)}`)

let clock = 1000
/* A FOLDER IN MEMORY, its names one whatever their case: a file or folder opened by another case is the same one and keeps
   the name it was made with */
function memoryDir(name = 'Work') {
    const files = new Map(), dirs = new Map()
    const missing = n => Object.assign(new Error(`not found: ${n}`), { name: 'NotFoundError' })
    const real = n => [...files.keys()].find(k => k.toLowerCase() === n.toLowerCase())
    const handle = n => ({
        kind: 'file', name: n,
        getFile: async () => {
            const x = files.get(n)
            if (!x) throw missing(n)
            return { name: n, lastModified: x.t, size: Buffer.byteLength(x.text), text: async () => { dir.reads++; return x.text } }
        },
        createWritable: async () => { let buf = ''; return { write: async s => { buf += s }, close: async () => { files.set(n, { text: buf, t: ++clock }) } } },
    })
    const dir = {
        kind: 'directory', name, files, dirs, reads: 0, perm: 'granted',
        async *values() { for (const d of dirs.values()) yield d; for (const n of [...files.keys()]) yield handle(n) },
        getDirectoryHandle: async (n, { create = false } = {}) => {
            if (!dirs.has(n)) { if (!create) throw missing(n); dirs.set(n, memoryDir(n)) }
            return dirs.get(n)
        },
        getFileHandle: async (n, { create = false } = {}) => {
            const r = real(n)
            if (r) return handle(r)
            if (!create) throw missing(n)
            files.set(n, { text: '', t: ++clock })
            return handle(n)
        },
        removeEntry: async n => { const r = real(n); if (!r) throw missing(n); files.delete(r) },
        queryPermission: async () => dir.perm, requestPermission: async () => (dir.perm = 'granted'),
        isSameEntry: async h => h === dir,
    }
    dir.put = (n, text) => files.set(n, { text, t: ++clock })
    dir.names = () => [...files.keys()].sort()
    return dir
}
const doc = M.createDoc()
const asset = M.extractAsset(doc, M.addObject(doc, 'root', { primitive: 'sphere' }).id)
const box = M.extractAsset(doc, M.addObject(doc, 'root', { primitive: 'box' }).id)
const fileOf = (...items) => JSON.stringify({ format: FORMAT, version: VERSION, items })
const mine = async L => (await L.list()).map(i => [i.name, i.where])

// ---- ITEMS AS FILES ----------------------------------------------------------------------------------------------------
{
    const root = memoryDir()
    const items = createFolderItems({ dir: root }), browser = memoryBackend()
    const L = createLibrary({ model: { ...M }, backend: browser, folder: () => items })
    const own = async () => (await L.list()).filter(i => i.source === 'mine').map(i => [i.name, i.where])
    eq('nothing kept there yet: none listed, and no subfolder made', [await own(), root.dirs.size], [[], 0])
    await L.add({ name: 'in the browser', asset })
    L.keepIn = 'folder'
    const a = await L.add({ name: 'Lens: v2?', tags: ['Glass'], asset })
    const lib = root.dirs.get(ITEMS_DIR)
    eq('a new one a file named for it, what Windows refuses in a name made _', [a.where, lib.names()], ['folder', ['Lens_ v2_.json']])
    const j = JSON.parse(lib.files.get('Lens_ v2_.json').text)
    ok('...a library file holding it, with nothing of where or whose it is', j.format === FORMAT && j.version === VERSION && j.items.length === 1
        && j.items[0].id === a.id && !['where', 'source', 'kind'].some(k => k in j.items[0]), JSON.stringify(Object.keys(j.items[0])))
    eq('...which Import reads', (await createLibrary({ model: M }).importLibrary(lib.files.get('Lens_ v2_.json').text)).added, 1)
    eq('the browser\'s and the folder\'s as one list', await own(), [['in the browser', 'browser'], ['Lens: v2?', 'folder']])

    await L.rename(a.id, 'lens')
    eq('renamed: its file with it, the id kept', [lib.names(), (await L.get(a.id)).name], [['lens.json'], 'lens'])
    await L.rename(a.id, 'Lens')
    eq('...by its case only: the file still there', [lib.names(), (await L.get(a.id))?.name], [['lens.json'], 'Lens'])
    const b = await L.add({ name: 'LENS', asset: box })
    eq('another of the same name, whatever its case: a file of its own', lib.names(), ['LENS 2.json', 'lens.json'])
    await L.update(b.id, { help: 'two' })
    eq('changed in place', [(await L.get(b.id)).help, lib.names().length], ['two', 2])
    const c = await L.duplicate(a.id)
    eq('a duplicate goes where the item is', [c.where, lib.names().includes('Lens copy.json')], ['folder', true])
    L.keepIn = 'browser'
    eq('...whatever new ones do', (await L.duplicate(a.id, { name: 'again' })).where, 'folder')
    await L.remove(c.id); await L.remove(b.id)
    eq('removed: their files gone, the others there', lib.names(), ['again.json', 'lens.json'])

    // moved either way, the id kept
    const m = await L.move(a.id, 'browser')
    eq('moved to the browser: its file gone, the same item', [m.id === a.id, m.where, lib.names(), (await browser.all()).some(i => i.id === a.id && !('where' in i))], [true, 'browser', ['again.json'], true])
    eq('...and back', [(await L.move(a.id, 'folder')).where, lib.names(), (await browser.all()).some(i => i.id === a.id)], ['folder', ['Lens.json', 'again.json'], false])
    await browser.put({ ...(await L.get(a.id)), where: undefined })
    eq('a move cut off half way: one item, not two', (await own()).filter(([n]) => n === 'Lens'), [['Lens', 'folder']])
    ok('the export has both places\' items', JSON.parse(await L.exportLibrary()).items.length === 3)
    // several at once: every one a file
    L.keepIn = 'folder'
    await Promise.all([1, 2, 3].map(() => L.add({ name: 'same', asset })))
    eq('several kept at once: a file each', lib.names().filter(n => n.startsWith('same')), ['same 2.json', 'same 3.json', 'same.json'])
}

// ---- FILES PUT THERE BY SOMETHING ELSE ---------------------------------------------------------------------------------
{
    const root = memoryDir(), lib = await root.getDirectoryHandle(ITEMS_DIR, { create: true })
    const items = createFolderItems({ dir: root })
    const L = createLibrary({ model: M, folder: () => items })
    const own = async () => (await L.list()).filter(i => i.source === 'mine')
    lib.put('notes.json', '{"hello": 1}'); lib.put('broken.json', '{'); lib.put('readme.txt', 'x')
    lib.put('newer.json', JSON.stringify({ format: FORMAT, version: VERSION + 1, items: [{ name: 'n', asset }] }))
    const odd = { name: 'from a newer program', asset: { kind: 'hologram' } }
    lib.put('library.json', fileOf({ id: 'mine:1', name: 'one', asset }, odd, { name: 'two', asset }, { id: 'mine:3', name: 'three', asset }))
    const warn = console.warn; console.warn = () => { }
    let all = await own()
    console.warn = warn
    eq('a library file of several: every item it can hold; other files not', all.map(i => i.name).sort(), ['one', 'three', 'two'])
    const two = all.find(i => i.name === 'two')
    ok('...one with no id gets one', two.id.startsWith('mine:') && new Set(all.map(i => i.id)).size === 3, two.id)
    await L.rename(two.id, 'second')
    await L.remove('mine:1')
    let j = JSON.parse(lib.files.get('library.json').text)
    eq('one changed and one removed: the file written again, the others and what it cannot hold as they were', j.items.map(i => i.name), ['from a newer program', 'second', 'three'])
    ok('...the item the same one', (await L.get(two.id))?.name === 'second')
    // a copy made on the disk: the first file's item stays that one
    lib.put('ball.json', fileOf({ id: 'mine:ball', name: 'ball', asset }))
    lib.put('ball copy.json', fileOf({ id: 'mine:ball', name: 'ball', asset: box }))
    all = (await own()).filter(i => i.name === 'ball')
    ok('a file copied on the disk: two items, the id the shorter name\'s', all.length === 2 && all[0].id !== all[1].id && JSON.stringify((await L.get('mine:ball')).asset) === JSON.stringify(asset))
    await L.remove('mine:ball')
    ok('...removing one leaves the other\'s file', !lib.files.has('ball.json') && lib.files.has('ball copy.json'))

    // noticed, and read again only then
    let told = 0
    L.on(() => told++)
    await own(); await L.look()
    eq('nothing changed: nobody told', told, 0)
    lib.reads = 0
    await own()
    eq('...and no file read again', lib.reads, 0)
    lib.put('new.json', fileOf({ id: 'mine:new', name: 'new', asset }))
    await L.look()
    ok('a file put there: told, and listed', told === 1 && (await own()).some(i => i.name === 'new'))
    eq('...reading that one alone', lib.reads, 1)
}

// ---- THE FOLDER NOT TO BE USED NOW -------------------------------------------------------------------------------------
{
    const root = memoryDir(), kv = memoryKv()
    let told = 0
    const F = createFolderPlace({ kv, picker: async () => root })
    const L = createLibrary({ model: M, backend: memoryBackend(), folder: folderItems(F) })
    F.on(() => { told++; L.changed() })
    await F.load()
    L.keepIn = 'folder'
    eq('no folder chosen: a new item goes into the browser', (await L.add({ name: 'x', asset })).where, 'browser')
    let why = null
    try { await L.move((await L.list()).find(i => i.name === 'x').id, 'folder') } catch (e) { why = e.message }
    ok('...and none is moved, said why, the item still there', /no folder/.test(why) && (await mine(L)).some(([n, w]) => n === 'x' && w === 'browser'), why)
    await F.choose()
    ok('chosen: told, once', told === 1 && F.dir === root, String(told))
    const y = await L.add({ name: 'y', asset })
    eq('...and kept there', y.where, 'folder')
    await F.refresh()
    ok('the same state looked at again: not told', told === 1)
    root.perm = 'prompt'
    await F.refresh()
    ok('its leave gone: told, its items not listed, the browser\'s still', told === 2 && F.dir === null && !(await mine(L)).some(([n]) => n === 'y') && (await mine(L)).some(([n]) => n === 'x'))
    await F.allow()
    ok('...allowed: back', told === 3 && (await mine(L)).some(([n]) => n === 'y'))
    // the projects in the same folder: the library is none of them
    eq('Projects on this PC do not list the library\'s files', await F.store.list(), [])
    // a disk that fails takes nothing else with it
    root.getDirectoryHandle = async () => { throw new Error('the disk is gone') }
    const warn = console.warn; console.warn = () => { }
    ok('a folder that cannot be read: the browser\'s items still listed', (await mine(L)).some(([n]) => n === 'x'))
    console.warn = warn
}

// ---- A PROJECT RENAMED BY ITS CASE ONLY (workspace/folder.js), on names that are one whatever their case -----------------
{
    const dir = memoryDir()
    const F = createFolderStore({ dir, kv: memoryKv() })
    const m = await F.create({ name: 'lamp', project: P.createProject([P.blankScene('a')]) })
    const n = await F.rename(m.id, 'Lamp')
    eq('its file still there, under the new name, the same project', [dir.names(), n.id === m.id, (await F.list()).map(x => x.name)], [['Lamp.json'], true, ['Lamp']])
}

// ---- AN ITEM BEING EDITED, its file changed on the disk meanwhile (edit.js save) -----------------------------------------
{
    const root = memoryDir(), items = createFolderItems({ dir: root })
    const L = createLibrary({ model: M, folder: () => items })
    const project = P.createProject([M.createDoc({ title: 'home' })])
    let current = project.scenes[0].key
    const BUILDER = { project, get current() { return current }, get doc() { return P.scene(project, current).doc }, commit() { } }
    const tree = { openScene: d => { const s = P.addScene(project, d); current = s.key ?? project.scenes.at(-1).key }, enterScene: k => { current = k }, closeScene() { }, select() { } }
    const said = []
    const E = installItemEditor({ BUILDER, RT: {}, library: L, tree, say: t => said.push(t) })
    L.keepIn = 'folder'
    const it = await L.add({ name: 'part', asset })
    const lib = root.dirs.get(ITEMS_DIR)
    await E.open(it)
    const scaled = () => { M.find(BUILDER.doc, BUILDER.doc.libraryItem.subject).node.transform.scale *= 2 }
    scaled()
    await L.rename(it.id, 'part A')
    BUILDER.doc.title = 'part A'
    await E.save()
    eq('saved to its file, one renamed in the panel meanwhile too', [lib.names(), JSON.parse(lib.files.get('part A.json').text).items[0].asset.node.transform.scale], [['part A.json'], 2])
    lib.put('part A.json', fileOf({ ...it, name: 'part A', asset: box }))
    scaled()
    await E.save()
    const theirs = JSON.parse(lib.files.get('part A.json').text).items[0], ours = JSON.parse(lib.files.get('part A copy.json')?.text ?? '{"items":[{}]}').items[0]
    ok('changed on the disk: that version left as it is, this one kept beside it, and said', JSON.stringify(theirs.asset) === JSON.stringify(box)
        && ours.asset?.node.transform.scale === 4 && /changed on the disk/.test(said.at(-1)), said.at(-1))
    ok('...the scene is the kept one\'s now, saved', BUILDER.doc.libraryItem.id === ours.id && !E.dirty)
}

console.log(fail ? `\n${fail} FAILED, ${pass} passed` : `${pass} assertions pass.`)
process.exit(fail ? 1 : 0)

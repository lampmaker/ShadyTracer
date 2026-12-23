//======================================================================================================================
// PROJECTS ON THIS PC -- a folder on the disk, chosen once, where each project is a file (0.90.0). The user, 2026-12-21:
// "Projects in this browser" and "projects on this PC", projects movable between them.
//
// WHY A FOLDER AND NOT ONLY THE BROWSER: the browser's storage is one browser's on one computer, cleared with its site
// data, and invisible to everything else. A file in a folder is backed up with the disk, can be put in git or a synced
// folder, opened by the page on localhost and on GitHub Pages alike (each has storage of its own), and read by
// File › Import anywhere.
//
// ONE PROJECT, ONE FILE: `<name>.json` in the folder, the WORKSPACE FORMAT File › Export ▸ Project file writes (its
// scenes, each with its view, the scene worked on, the renderer's settings), so a file here is a file like any other.
// The folder's own .json files that are not a workspace or a project (a scene file, anything else) are left alone and
// not listed. Subfolders are not looked into:
// `library/` is the user's library items (library/folder.js, 0.next).
//
// WHAT IS NOT IN THE FILE is kept beside it in the browser (`kv`, a small store of the page's own):
//   - an id per file, so a tab's lock (tabs.js) and the autosave's target survive a rename;
//   - what the list shows (scenes, titles) with the file's size and time, so the list does not read every file every
//     few seconds -- only a file that changed is read again;
//   - when it was opened here (store.js latest);
//   - THE SESSION (the camera, the settings): written as it moves, which while orbiting is every second. Written to
//     the file that often it would write a project of megabytes for each turn of the view; it reaches the file with the
//     next save of the scenes, Ctrl+S, or another project opened (settle), and is read from here until then. A file someone else changed since is read as the
//     file has it.
//   - nothing of a library item being edited (library/edit.js): a file holds the user's scenes, as an exported one
//     does (project.withoutItems). Reloading during an item's edit comes back without the item's editor.
//
// A FILE CHANGED ON THE DISK BY SOMETHING ELSE since this page read or wrote it (another browser, another computer
// syncing the folder, an editor) is NOT written over: the save is refused, and says so. The autosave says it once,
// and the project is opened again from the panel to see the disk's version.
//
// THE FOLDER'S HANDLE (the File System Access API, showDirectoryPicker: Chromium's, not Firefox's or Safari's) is kept
// in the same small store, so it is chosen once. The browser asks again for leave to write in it after a restart,
// which only a click may grant (createFolderPlace allow); Chrome offers "Allow on every visit" for that.
//
// PURE but for the handles given it: test/folder.test.mjs runs it in node over a folder in memory.
//======================================================================================================================

import * as P from '../builder/project.js'
import { workspaceText } from './store.js'

/** Whether an id is a folder project's: a browser project's id starts with 'p' (store.js newId), a folder's with 'f'. */
export const isFolderId = id => typeof id === 'string' && id.startsWith('f')

/* a name as a file's stem: what Windows refuses in a name, and control characters, become `_` */
export const stemOf = name => (String(name ?? '').trim().replace(/[<>:"/\\|?*\u0000-\u001f]+/g, '_').replace(/[. ]+$/, '') || 'Project')
const isJson = n => /\.json$/i.test(n)
const stem = n => n.replace(/\.json$/i, '')

/* WHAT THE LIST SHOWS of a file, from its text without the full read: a workspace's or a project's scenes. Anything
   else is not one of ours: null. */
const summarize = text => {
    let raw
    try { raw = JSON.parse(text) } catch { return null }
    const proj = raw?.format === P.WORKSPACE_FORMAT ? raw.project : raw?.format === P.FORMAT ? raw : null
    if (!Array.isArray(proj?.scenes)) return null
    const scenes = proj.scenes.filter(s => s?.doc && !s.doc.libraryItem)
    return { scenes: scenes.length, titles: scenes.map(s => String(s.doc.title ?? '')) }
}

/** THE PAGE'S OWN SMALL STORE, in IndexedDB: the folder's handle and what is kept beside its files. */
export function indexedDbKv(name = 'raytracer.folder') {
    let opened = null
    const db = () => opened ??= new Promise((res, rej) => {
        const r = indexedDB.open(name, 1)
        r.onupgradeneeded = () => r.result.createObjectStore('kv')
        r.onsuccess = () => res(r.result)
        r.onerror = () => rej(r.error)
    }).catch(e => { opened = null; throw e })
    const run = async (mode, fn) => {
        const d = await db()
        return new Promise((res, rej) => {
            const t = d.transaction(['kv'], mode)
            const q = fn(t.objectStore('kv'))
            t.oncomplete = () => res(q?.result)
            t.onerror = () => rej(t.error)
            t.onabort = () => rej(t.error ?? new Error('aborted'))
        })
    }
    return {
        get: async k => (await run('readonly', s => s.get(k))) ?? null,
        put: (k, v) => run('readwrite', s => s.put(v, k)),
        del: k => run('readwrite', s => s.delete(k)),
        keys: async () => (await run('readonly', s => s.getAllKeys())) ?? [],
    }
}

/** The same in memory: a test, or a browser that refuses storage. Values are cloned, as IndexedDB's are -- but a
 *  folder's handle is kept as it is, which structuredClone cannot copy outside a browser. */
export function memoryKv() {
    const m = new Map()
    const copy = v => { try { return structuredClone(v) } catch { return v } }
    return {
        get: async k => m.has(k) ? copy(m.get(k)) : null,
        put: async (k, v) => { m.set(k, copy(v)) },
        del: async k => { m.delete(k) },
        keys: async () => [...m.keys()],
    }
}

/**
 * THE PROJECTS IN ONE FOLDER, with the browser store's methods (store.js createProjectStore), so the session, the
 * autosave and the panel use it as they use that one.
 * @param dir  a FileSystemDirectoryHandle, leave to write in it granted
 * @param kv   indexedDbKv() or memoryKv(): what is kept beside the files
 */
export function createFolderStore({ dir, kv, now = () => Date.now() }) {
    const K = name => `file:${name}`
    const newId = () => `f${now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

    /* EVERY .json FILE, each with what the list needs: read again only when its size or time moved */
    const scan = async () => {
        const out = []
        for await (const h of dir.values()) {
            if (h.kind !== 'file' || !isJson(h.name)) continue
            let f
            try { f = await h.getFile() } catch { continue }
            let c = await kv.get(K(h.name))
            if (!c || c.stamp !== f.lastModified || c.size !== f.size || !('summary' in c)) {
                let summary = null
                try { summary = summarize(await f.text()) } catch { }
                c = { ...(c ?? {}), id: c?.id ?? newId(), stamp: f.lastModified, size: f.size, summary }
                await kv.put(K(h.name), c)
            }
            out.push({ name: h.name, file: f, c })
        }
        return out
    }
    const metaOf = ({ name, file, c }) => ({
        id: c.id, name: stem(name), file: name, where: 'folder',
        created: c.created ?? file.lastModified, modified: file.lastModified, opened: c.opened ?? 0, saved: c.saved ?? file.lastModified,
        scenes: c.summary.scenes, titles: c.summary.titles,
    })
    const projects = async () => (await scan()).filter(e => e.c.summary)
    const find = async id => {
        const e = (await projects()).find(x => x.c.id === id)
        if (!e) throw new Error(`no project '${id}' in the folder '${dir.name}' (renamed or removed on the disk?)`)
        return e
    }
    const stems = async () => { const s = []; for await (const h of dir.values()) if (h.kind === 'file' && isJson(h.name)) s.push(stem(h.name).toLowerCase()); return s }
    /* a stem no file in the folder has (a name differing only in case is the same file on Windows and macOS) */
    const freeName = async (name, except = null) => {
        const used = (await stems()).filter(s => s !== except?.toLowerCase())
        const base = stemOf(name)
        if (!used.includes(base.toLowerCase())) return base
        let i = 2
        while (used.includes(`${base} ${i}`.toLowerCase())) i++
        return `${base} ${i}`
    }
    const write = async (name, text) => {
        const h = await dir.getFileHandle(name, { create: true })
        const w = await h.createWritable()
        await w.write(text)
        await w.close()
        return h.getFile()
    }
    /* THE FILE'S TEXT: a workspace of the user's scenes (no library item), each with its view -- the session's over the
       documents' -- written as File › Export ▸ Project file writes one, so the file is the same whichever wrote it. Put
       together as the browser store reads a project (store.js workspaceText), then written out whole: the session's
       views go into the scenes' documents, where a file keeps them, not beside them. */
    const fileText = (project, session = {}) => {
        const { project: p, current } = P.withoutItems(project, session.current ?? project.scenes[0].key)
        const w = P.parse(workspaceText(P.serialize(p), { ...session, current })).workspace
        return P.serializeWorkspace(w.project, w.current, w.renderer)
    }
    /* after a write of ours: what the list shows, and the time the next save checks the disk against */
    const wrote = async (name, f, c, extra = {}) => {
        const n = { ...c, ...extra, stamp: f.lastModified, size: f.size, known: f.lastModified, behind: false, summary: summarize(await f.text()) }
        await kv.put(K(name), n)
        return n
    }

    const S = {
        where: 'folder',
        get name() { return dir.name },
        async list() {
            return (await projects()).map(metaOf).sort((a, b) => (b.modified ?? 0) - (a.modified ?? 0) || String(a.name).localeCompare(String(b.name)))
        },
        async latest() {
            const at = m => Math.max(m.opened ?? 0, m.saved ?? 0)
            return (await S.list()).sort((a, b) => at(b) - at(a))[0] ?? null
        },
        meta: async id => metaOf(await find(id)),
        async create({ name = 'My project', project, session = {} } = {}) {
            if (!project) throw new Error('a project to keep is needed')
            const file = `${await freeName(name)}.json`
            const t = now()
            const f = await write(file, fileText(project, session))
            const c = await wrote(file, f, { id: newId() }, { created: t, opened: t, saved: t, session: structuredClone(session) })
            return metaOf({ name: file, file: f, c })
        },
        /** The scenes, when they changed, written to the file -- unless something else changed the file since this page
         *  read or wrote it. The session alone is kept beside the file (above). */
        async save(id, { project = null, session = null } = {}) {
            const e = await find(id)
            let c = e.c
            if (session) c = { ...c, session: structuredClone(session), behind: true }
            if (project) {
                if (c.known != null && c.known !== e.file.lastModified)
                    throw new Error(`'${e.name}' was changed on the disk since it was opened here, and is not written over: open it again from the Project panel to see that version (File › Export ▸ Project file keeps this one)`)
                const f = await write(e.name, fileText(project, c.session ?? {}))
                c = await wrote(e.name, f, c, { saved: now() })
                return metaOf({ name: e.name, file: f, c })
            }
            if (!session) return metaOf(e)
            c.saved = now()
            await kv.put(K(e.name), c)
            return metaOf({ ...e, c })
        },
        /** As the browser store's read: { meta, workspace, item } -- item always null (above). The session kept beside
         *  the file is used while the file is as this page last left it. */
        async read(id) {
            const e = await find(id)
            const text = await e.file.text()
            const r = P.parse(text)
            if (r.doc) throw new Error(`'${e.name}' is a scene file, not a project`)
            let w = r.workspace ?? { project: r.project, current: r.project.scenes[0].key, renderer: {} }
            const mine = e.c.session && e.c.known === e.file.lastModified
            if (mine) w = P.parse(workspaceText(P.serialize(w.project), e.c.session)).workspace
            await kv.put(K(e.name), { ...e.c, known: e.file.lastModified })
            return { meta: metaOf(e), workspace: w, item: null }
        },
        /** A workspace file, as the browser store's text(): here the file with the views kept beside it. One that cannot
         *  be read is given as it is on the disk. */
        async text(id, { app = null } = {}) {
            const e = await find(id)
            try {
                const { workspace: w } = await S.read(id)
                return P.serializeWorkspace(w.project, w.current, w.renderer, { app })
            } catch { return e.file.text() }
        },
        /** THE SESSION INTO THE FILE, when only beside it (above): Ctrl+S, and another project opened (session.js
         *  saveNow) -- so the file has the camera it was left at. Not over a file changed on the disk. */
        async settle(id) {
            const e = await find(id)
            if (!e.c.behind || !e.c.session || (e.c.known != null && e.c.known !== e.file.lastModified)) return false
            const r = P.parse(await e.file.text())
            const project = r.workspace?.project ?? r.project
            if (!project) return false
            const f = await write(e.name, fileText(project, e.c.session))
            await wrote(e.name, f, e.c)
            return true
        },
        async touch(id) {
            const e = await find(id)
            await kv.put(K(e.name), { ...e.c, opened: now() })
            return metaOf(e)
        },
        /** The file renamed: written under the new name, the old one removed, the id kept (a tab's lock stays good). */
        async rename(id, name) {
            const e = await find(id)
            const to = `${await freeName(name, stem(e.name))}.json`
            if (to === e.name) return metaOf(e)
            const text = await e.file.text()
            /* ONLY THE CASE DIFFERS ("lamp" to "Lamp"): on Windows and macOS the new name is the old file, and removing the
               old one would delete the project just written -- so by way of a third name */
            const by = to.toLowerCase() === e.name.toLowerCase() ? `${await freeName(`${name} (renaming)`)}.json` : null
            if (by) { await write(by, text); await dir.removeEntry(e.name) }
            const f = await write(to, text)
            await dir.removeEntry(by ?? e.name)
            await kv.del(K(e.name))
            const c = await wrote(to, f, e.c)
            return metaOf({ name: to, file: f, c })
        },
        async duplicate(id, name = null) {
            const e = await find(id), t = now()
            const file = `${await freeName(name ?? `${stem(e.name)} copy`)}.json`
            const f = await write(file, await e.file.text())
            const { known: _, ...c0 } = e.c
            const c = await wrote(file, f, { ...c0, id: newId() }, { created: t, opened: t, saved: t })
            return metaOf({ name: file, file: f, c })
        },
        /** The file deleted from the disk. */
        async remove(id) {
            const e = await find(id)
            await dir.removeEntry(e.name)
            await kv.del(K(e.name))
        },
        async importText(text, name = 'Imported project') {
            const r = P.parse(text)
            if (r.doc) throw new Error('a scene file goes into the open project (File › Open), not into a project of its own')
            const w = r.workspace ?? { project: r.project, current: r.project.scenes[0].key, renderer: {} }
            return S.create({ name, project: w.project, session: { current: w.current, renderer: w.renderer } })
        },
        /** As the browser store's (0.90.0, the Project panel's Copy to project). */
        async addScenes(id, docs) {
            if (!docs?.length) throw new Error('no scene to add')
            const { workspace: w } = await S.read(id)
            const added = P.importScenes(w.project, docs)
            return { meta: await S.save(id, { project: w.project }), keys: added.map(x => x.key) }
        },
    }
    return S
}

/**
 * THE FOLDER CHOSEN, kept between visits, and whether the page may write in it now.
 * @param kv      indexedDbKv() or memoryKv()
 * @param picker  window.showDirectoryPicker (absent: no folder in this browser)
 *
 *   const F = createFolderPlace({ kv })
 *   await F.load()       the folder chosen before, and its leave as the browser has it now (no question asked)
 *   F.state              'unsupported' | 'none' (no folder chosen) | 'prompt' (a click must allow it) | 'granted' | 'denied'
 *   F.name               the folder's name
 *   F.store              createFolderStore over it while 'granted', else null
 *   F.dir                the folder's handle while 'granted', else null (library/folder.js keeps items in it)
 *   F.on(fn)             told when the state or the folder is another; returns the way to stop
 *   await F.choose()     the picker (a click's): another folder, what was kept beside the old one's files forgotten
 *   await F.allow()      the browser's question (a click's): 'granted' or not
 *   await F.forget()     no folder: the files stay on the disk
 */
export function createFolderPlace({ kv, picker = globalThis.showDirectoryPicker, now = () => Date.now() }) {
    let handle = null, state = typeof picker === 'function' ? 'none' : 'unsupported', store = null
    const MODE = { mode: 'readwrite' }
    const listeners = new Set()
    let told = null                         // the handle the listeners were last told of
    const settle = async (ask = false) => {
        const was = [state, told]
        await check(ask)
        told = handle
        if (was[0] !== state || was[1] !== told) for (const f of listeners) { try { f(state) } catch (e) { console.error('[folder]', e) } }
        return state
    }
    const check = async ask => {
        if (!handle) { state = typeof picker === 'function' ? 'none' : 'unsupported'; store = null; return state }
        let s = 'prompt'
        try { s = ask ? await handle.requestPermission(MODE) : await handle.queryPermission(MODE) } catch (e) { console.warn('[folder] permission:', e?.message) }
        state = s
        store = s === 'granted' ? createFolderStore({ dir: handle, kv, now }) : null
        return state
    }
    const clearFiles = async () => { for (const k of await kv.keys()) if (String(k).startsWith('file:')) await kv.del(k) }
    return {
        get state() { return state },
        get name() { return handle?.name ?? null },
        get store() { return store },
        get dir() { return store ? handle : null },
        on(fn) { listeners.add(fn); return () => listeners.delete(fn) },
        async load() {
            try { handle = await kv.get('handle') } catch { handle = null }
            /* a browser without the picker may still find a handle another one kept: it cannot use it */
            if (typeof picker !== 'function') { state = 'unsupported'; return state }
            return settle(false)
        },
        /** The state again, as the browser has it now (it may have been granted or taken away in its settings). */
        refresh: () => settle(false),
        async choose() {
            if (typeof picker !== 'function') throw new Error('this browser cannot keep projects in a folder (Chrome and Edge can)')
            const h = await picker({ id: 'shadytracer-projects', mode: 'readwrite' })
            const same = handle && await handle.isSameEntry?.(h).catch(() => false)
            if (!same) await clearFiles()
            handle = h
            await kv.put('handle', h)
            return settle(true)
        },
        allow: () => settle(true),
        async forget() {
            handle = null
            await kv.del('handle')
            await clearFiles()
            return settle(false)
        },
    }
}

/**
 * THE BROWSER'S PROJECTS AND THE FOLDER'S AS ONE STORE: each call goes to the store the id belongs to, the list is
 * both, each meta marked `where`. `folder()` is the folder's store, or null while there is none or no leave to write
 * in it -- its projects are then not listed, and a call naming one says why.
 */
export function combineStores({ browser, folder = () => null }) {
    const tag = m => m && { ...m, where: m.where ?? 'browser' }
    const of = id => {
        if (!isFolderId(id)) return browser
        const f = folder()
        if (!f) throw new Error('that project is in the folder on this PC, which this page may not use now: allow it in the Project panel')
        return f
    }
    const at = m => Math.max(m.opened ?? 0, m.saved ?? 0, m.modified ?? 0)
    const S = {
        /** Whether a project's store can be reached now (autosave.js recover keeps a flush for one that cannot). */
        reachable: id => !isFolderId(id) || !!folder(),
        async list() {
            const f = folder()
            let theirs = []
            if (f) try { theirs = await f.list() } catch (e) { console.warn('[folder] cannot list:', e?.message) }
            return [...(await browser.list()).map(tag), ...theirs]
                .sort((a, b) => (b.modified ?? 0) - (a.modified ?? 0) || String(a.name).localeCompare(String(b.name)))
        },
        async latest() {
            const f = folder()
            let theirs = null
            if (f) try { theirs = await f.latest() } catch (e) { console.warn('[folder] cannot list:', e?.message) }
            const mine = tag(await browser.latest())
            return [mine, theirs].filter(Boolean).sort((a, b) => at(b) - at(a))[0] ?? null
        },
        meta: async id => tag(await of(id).meta(id)),
        /** A new project, in the browser or (`where: 'folder'`) in the folder. */
        async create({ where = 'browser', ...o } = {}) {
            if (where !== 'folder') return tag(await browser.create(o))
            const f = folder()
            if (!f) throw new Error('no folder to keep it in: choose one in the Project panel')
            return f.create(o)
        },
        save: async (id, o) => tag(await of(id).save(id, o)),
        read: async id => { const r = await of(id).read(id); return { ...r, meta: tag(r.meta) } },
        text: (id, o) => of(id).text(id, o),
        settle: async id => { const s = of(id); return s.settle ? s.settle(id) : false },
        touch: async id => tag(await of(id).touch(id)),
        rename: async (id, name) => tag(await of(id).rename(id, name)),
        duplicate: async (id, name) => tag(await of(id).duplicate(id, name)),
        remove: id => of(id).remove(id),
        importText: async (text, name) => tag(await browser.importText(text, name)),
        addScenes: async (id, docs) => {
            const s = of(id)
            if (!s.addScenes) throw new Error('this store cannot add scenes')
            const r = await s.addScenes(id, docs)
            return { ...r, meta: tag(r.meta) }
        },
        /**
         * A PROJECT MOVED to the browser or the folder: written there as its file would be (text: its scenes with their
         * views, the scene worked on, the settings), then removed where it was. Returns the new meta; the id is a new
         * one. The caller sees to the tabs and the autosave (session.js move).
         */
        async move(id, where) {
            const from = of(id), m = await from.meta(id)
            if ((m.where ?? 'browser') === where) return tag(m)
            const to = where === 'folder' ? folder() : browser
            if (!to) throw new Error('no folder to move it to: choose one in the Project panel')
            const text = await from.text(id)
            const P2 = P.parse(text)                       // one that cannot be read is not moved: it would be lost
            if (!P2.workspace) throw new Error(`'${m.name}' cannot be read, so it is not moved`)
            const n = await to.importText(text, m.name)
            await from.remove(id)
            return tag(n)
        },
    }
    return S
}

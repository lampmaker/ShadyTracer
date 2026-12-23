//======================================================================================================================
// THE USER'S LIBRARY ITEMS ON THIS PC (0.next) -- a file each, in `library/` inside the folder chosen for Projects on
// this PC (workspace/folder.js). The user, 2026-12-23: projects can be kept on the disk, "maybe good to do that for the
// library too".
//
// THE SAME FOLDER, not a second one: one choice, and one question from the browser after a restart. Its subfolders are
// not looked into for projects, so nothing in `library/` is taken for one. The subfolder is made with the first item.
//
// ONE ITEM, ONE FILE, named for it: a library file (store.js FORMAT) holding that item, so the panel's Import reads it
// anywhere. A library file put there by hand is listed too, with all its items when it holds several (an exported
// library.json): changing or removing one of those writes the file again with the others as they were. A file that is
// not a library file, or a newer one than this program reads, is left alone and not listed.
//
// THE ID IS IN THE FILE, so an item is the same one in every browser that uses the folder, and stays it when renamed or
// moved between the browser and the folder -- an item open in the editor is still that item. A copy of a file made on
// the disk has the same id: the file with the shorter name keeps it ("ball.json" before "ball copy.json"), the other
// goes by its file name until it is written.
//
// READ FROM THE DISK each time, a file's contents only when its time or size moved: another browser, a synced folder or
// an editor may have changed it, and a change here goes over what the file holds then, not over what was read at the
// start. What the item editor does with an item changed meanwhile is its own (edit.js save).
//
// The methods of store.js's indexedDbBackend, so the library uses it as it uses that one. PURE but for the handle given:
// test/folder.test.mjs runs it in node over a folder in memory.
//======================================================================================================================
import { FORMAT, VERSION, problemOf } from './store.js'
import { stemOf } from '../workspace/folder.js'
import { stamp } from '../version.js'

/** The subfolder the items are in. */
export const ITEMS_DIR = 'library'
const isJson = n => /\.json$/i.test(n)
const stem = n => n.replace(/\.json$/i, '')
const same = (a, b) => a.toLowerCase() === b.toLowerCase()

/**
 * @param dir  the chosen folder's FileSystemDirectoryHandle, leave to write in it granted
 * @returns { all, put, delete, changed }
 */
export function createFolderItems({ dir }) {
    const cache = new Map()                 // file name -> { stamp, size, items: the file's own list, or null }
    let seen = ''                           // the files as all() last read them (changed())

    const sub = async (create = false) => {
        try { return await dir.getDirectoryHandle(ITEMS_DIR, { create }) } catch (e) {
            if (!create && e?.name === 'NotFoundError') return null          // no item kept here yet
            throw e
        }
    }
    /* the .json files as they are now, the shorter names first (above) */
    const files = async () => {
        const d = await sub(), out = []
        if (!d) return out
        for await (const h of d.values()) {
            if (h.kind !== 'file' || !isJson(h.name)) continue
            try { out.push({ name: h.name, file: await h.getFile() }) } catch { }      // gone since it was listed
        }
        return out.sort((a, b) => a.name.length - b.name.length || a.name.localeCompare(b.name))
    }
    const signature = fs => fs.map(f => `${f.name}|${f.file.lastModified}|${f.file.size}`).join('\n')
    const itemsOf = async ({ name, file }) => {
        const c = cache.get(name)
        if (c && c.stamp === file.lastModified && c.size === file.size) return c.items
        let items = null
        try {
            const j = JSON.parse(await file.text())
            if (j?.format === FORMAT && j.version <= VERSION && Array.isArray(j.items)) items = j.items
        } catch (e) { console.warn(`[library] ${ITEMS_DIR}/${name} not read:`, e?.message) }
        cache.set(name, { stamp: file.lastModified, size: file.size, items })
        return items
    }
    /* EVERY ITEM with where it is: { item (its id settled), name: the file's, at: its place in it, items: the file's all } */
    const scan = async () => {
        const fs = await files(), out = [], ids = new Set()
        for (const f of fs) {
            const items = await itemsOf(f)
            for (const [at, it] of (items ?? []).entries()) {
                if (problemOf(it)) continue
                let id = it.id
                if (typeof id !== 'string' || !id.startsWith('mine:') || ids.has(id)) id = `mine:disk:${f.name}:${at}`
                while (ids.has(id)) id += '_'
                ids.add(id)
                out.push({ item: { ...it, id }, name: f.name, at, items })
            }
        }
        return { entries: out, names: fs.map(f => stem(f.name)), sig: signature(fs) }
    }
    /* a stem no file there has: a name differing only in case is the same file on Windows and macOS */
    const freeName = (name, names, except = null) => {
        const used = names.filter(n => except === null || !same(n, except)), base = stemOf(name)
        const taken = n => used.some(u => same(u, n))
        if (!taken(base)) return base
        let i = 2
        while (taken(`${base} ${i}`)) i++
        return `${base} ${i}`
    }
    const write = async (name, items) => {
        const h = await (await sub(true)).getFileHandle(name, { create: true })
        const w = await h.createWritable()
        await w.write(JSON.stringify({ format: FORMAT, version: VERSION, app: stamp(), items }, null, 1))
        await w.close()
        cache.delete(name)
    }
    const removeFile = async name => { await (await sub()).removeEntry(name); cache.delete(name) }
    /* ONE CHANGE AT A TIME: two at once would find the same name free */
    let last = Promise.resolve()
    const inTurn = fn => { const p = last.then(fn); last = p.catch(() => { }); return p }

    return {
        all: () => inTurn(async () => { const s = await scan(); seen = s.sig; return s.entries.map(e => structuredClone(e.item)) }),
        /** An item written: over the one with its id, its file renamed with it, or in a file of its own. */
        put: item => inTurn(async () => {
            const { entries, names } = await scan()
            const e = entries.find(x => x.item.id === item.id)
            if (!e) return write(`${freeName(item.name, names)}.json`, [item])
            if (e.items.length > 1) return write(e.name, e.items.map((x, i) => i === e.at ? item : x))
            const to = item.name === e.item.name ? e.name : `${freeName(item.name, names, stem(e.name))}.json`
            // only the case differs: on Windows and macOS that is this very file, and removing the old name would delete it
            if (same(to, e.name)) return write(e.name, [item])
            await write(to, [item])
            await removeFile(e.name)
        }),
        /** An item gone: its file deleted from the disk, or the file written again without it when it holds others. */
        delete: id => inTurn(async () => {
            const e = (await scan()).entries.find(x => x.item.id === id)
            if (!e) return
            if (e.items.length > 1) await write(e.name, e.items.filter((_, i) => i !== e.at))
            else await removeFile(e.name)
        }),
        /** Whether the files are not as all() last read them: something else wrote there. Reads no file's contents. */
        changed: () => inTurn(async () => signature(await files()) !== seen),
    }
}

/** The items in the folder of `place` (workspace/folder.js createFolderPlace) as store.js's createLibrary takes them: a
 *  function giving them while the page may use the folder, else null. */
export function folderItems(place) {
    let dir = null, items = null
    return () => {
        if (place.dir !== dir) { dir = place.dir; items = dir ? createFolderItems({ dir }) : null }
        return items
    }
}

// Dependencies used to create the package.
// When genanki.js is loaded with a <script> tag, the global `SQL` (or `initSqlJs`),
// `JSZip` and `saveAs` (FileSaver.js, optional) are used.
// The npm builds (ES module / CommonJS) set these from the installed packages.
const genankiDeps = {
    SQL: null,          // initialized sql.js, see setSqlJs()
    sqlPromise: null,   // Promise<SQL> while sql.js is being loaded
    loadSqlJs: null,    // () => Promise<SQL>
    JSZip: null,
    saveAs: null,
}

/**
 * Use an initialized sql.js instance for all packages.
 * `SQL` is the value `initSqlJs()` resolves to.
 */
function setSqlJs(SQL) {
    genankiDeps.SQL = SQL
}

function resolveSqlJs(packageSQL) {
    if (packageSQL) return Promise.resolve(packageSQL)
    if (genankiDeps.SQL) return Promise.resolve(genankiDeps.SQL)
    if (typeof SQL !== "undefined" && SQL) return Promise.resolve(SQL)

    if (!genankiDeps.sqlPromise) {
        let load = genankiDeps.loadSqlJs
        if (!load && typeof initSqlJs === "function") {
            load = () => initSqlJs()
        }
        if (!load) {
            return Promise.reject(new Error("sql.js is not loaded. Add sql.js to the page and assign the result " +
                "of initSqlJs() to a global `SQL` variable, or pass it with setSqlJs(SQL)."))
        }
        genankiDeps.sqlPromise = load().then(sql => {
            genankiDeps.SQL = sql
            return sql
        }, err => {
            genankiDeps.sqlPromise = null
            throw err
        })
    }
    return genankiDeps.sqlPromise
}

function resolveJSZip() {
    if (genankiDeps.JSZip) return genankiDeps.JSZip
    if (typeof JSZip !== "undefined" && JSZip) return JSZip
    throw new Error("JSZip is not loaded. Add jszip.min.js to the page.")
}

function saveFile(content, filename) {
    const saver = genankiDeps.saveAs || (typeof saveAs === "function" ? saveAs : null)
    if (saver) {
        saver(content, filename)
        return
    }

    // FileSaver.js is optional, download with a temporary link instead
    if (typeof document !== "undefined" && typeof URL !== "undefined" && URL.createObjectURL) {
        const url = URL.createObjectURL(content)
        const a = document.createElement("a")
        a.href = url
        a.download = filename
        a.style.display = "none"
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        setTimeout(() => URL.revokeObjectURL(url), 40000)
        return
    }

    throw new Error("writeToFile() can only download files in a browser. " +
        "Use package.generate('nodebuffer') or package.generate('uint8array') and write the result to a file.")
}

class Package {
    constructor() {
        this.decks = []
        this.media = []
        this.SQL = null
    }

    /**
     * Use an initialized sql.js instance for this package.
     */
    setSqlJs(SQL) {
        this.SQL = SQL
        return this
    }

    addDeck(deck) {
        // adding the same deck twice would duplicate all of its notes
        if (!this.decks.includes(deck)) {
            this.decks.push(deck)
        }
    }

    addMedia(data, name) {
        this.media.push({ name, data })
    }

    addMediaFile(filename, name = null) {
        this.media.push({ name: name || filename, filename })
    }

    /**
     * Create the .apkg file content.
     * `type` is any JSZip output type: "blob" (default), "uint8array", "arraybuffer", "base64",
     * or "nodebuffer" (Node.js only).
     * Returns a Promise.
     */
    generate(type = "blob") {
        return resolveSqlJs(this.SQL).then(SQL => {
            const ZipClass = resolveJSZip()

            const db = new SQL.Database()
            let data
            try {
                db.run(APKG_SCHEMA)
                this.write(db)
                data = db.export()
            } finally {
                db.close()
            }

            const zip = new ZipClass()
            zip.file("collection.anki2", data)

            const media_info = {}

            this.media.forEach((m, i) => {
                if (m.filename != null) {
                    zip.file(i.toString(), m.filename)
                } else {
                    zip.file(i.toString(), m.data)
                }

                media_info[i] = m.name
            })

            zip.file('media', JSON.stringify(media_info))

            return zip.generateAsync({ type, mimeType: "application/apkg" })
        })
    }

    /**
     * Download the package as `filename` (browser only).
     * Returns a Promise that resolves with the generated Blob.
     */
    writeToFile(filename) {
        return this.generate("blob").then(content => {
            saveFile(content, filename)
            return content
        })
    }


    write(db) {
        const now = new Date
        const models = {}
        const decks = {}

        // AnkiDroid failed to import subdeck, So add a Default deck
        decks["1"] = {...defaultDeck, id: 1, name: "Default"}

        this.decks.forEach(d => {
            d.notes.forEach(n => models[n.model.props.id] = n.model.props)
            decks[d.id] = {
                ...defaultDeck,
                id: d.id,
                name: d.name,
                desc: d.desc,
            }
        })

        const col = [
            null,                           // id
            (+now / 1000) | 0,              // crt
            +now,                           // mod
            +now,                           // scm
            11,                             // ver
            0,                              // dty
            0,                              // usn
            0,                              // ls
            JSON.stringify(defaultConf),    // conf
            JSON.stringify(models),         // models
            JSON.stringify(decks),          // decks
            JSON.stringify({ 1: { id: 1, ...defaultDeckConf } }),    // dconf
            JSON.stringify({}),             // tags
        ]

        db.prepare(`INSERT INTO col
         (id, crt, mod, scm, ver, dty, usn, ls, conf, models, decks, dconf, tags)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(col)

        const insert_notes = db.prepare(`INSERT INTO notes (id, guid, mid, mod, usn, tags, flds, sfld, csum, flags, data)
        VALUES (null, ?, ?, ?, ?, ?, ?, ?, 0, 0, '')`)

        const insert_cards = db.prepare(`INSERT INTO cards (id, nid, did, ord, mod, usn, type, queue, due, ivl, factor, reps, lapses, left, odue, odid, flags, data)
        VALUES (null, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, 0, 0, 0, 0, 0, '')`)

        for (const deck of this.decks) {
            for (const note of deck.notes) {
                var tags = note.tags == null ? '' : note.tags.join(' ')
                insert_notes.run(
                    [
                        note.guid,                  // guid
                        note.model.props.id,        // mid
                        (+now / 1000) | 0,          // mod
                        -1,                         // usn
                        tags,                       // tags
                        note.fields.join('\x1f'),   // flds
                        0,                          // sfld
                    ])

                var rowID = db.exec("select last_insert_rowid();")
                var note_id = rowID[0]['values'][0][0];

                for (const card_ord of note.cards) {
                    insert_cards.run(
                        [
                            note_id,            // nid
                            deck.id,            // did
                            card_ord,           // ord
                            (+now / 1000) | 0,  // mod
                            -1,                 // usn
                            0,                  // type 0=new, 1=learning, 2=due
                            0,                  // queue -1 for suspended
                        ])
                }
            }
        }

        insert_notes.free()
        insert_cards.free()
    }
}
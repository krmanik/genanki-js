// Shared checks used by the tests of every build (ES module, CommonJS, <script>).
const assert = require("node:assert/strict")
const JSZip = require("jszip")
const initSqlJs = require("sql.js/dist/sql-wasm-inline.js")

async function readApkg(data) {
    const zip = await JSZip.loadAsync(data)
    const SQL = await initSqlJs()
    const db = new SQL.Database(await zip.file("collection.anki2").async("uint8array"))
    const rows = (sql) => {
        const r = db.exec(sql)
        return r.length ? r[0].values : []
    }
    const result = {
        notes: rows("select guid, flds, tags from notes order by id"),
        cards: rows("select nid, did, ord from cards order by id"),
        models: JSON.parse(rows("select models from col")[0][0]),
        decks: JSON.parse(rows("select decks from col")[0][0]),
        media: JSON.parse(await zip.file("media").async("string")),
        zip,
    }
    db.close()
    return result
}

function basicModel(genanki) {
    return new genanki.Model({
        name: "Basic (and reversed card)",
        id: "1543634829843",
        flds: [{ name: "Front" }, { name: "Back" }],
        req: [[0, "all", [0]], [1, "all", [1]]],
        tmpls: [
            { name: "Card 1", qfmt: "{{Front}}", afmt: "{{FrontSide}}<hr id=answer>{{Back}}" },
            { name: "Card 2", qfmt: "{{Back}}", afmt: "{{FrontSide}}<hr id=answer>{{Front}}" },
        ],
    })
}

function clozeModel(genanki) {
    return new genanki.ClozeModel({
        name: "Cloze",
        id: "1550428389000",
        flds: [{ name: "Text" }, { name: "Back Extra" }],
        tmpl: { qfmt: "{{cloze:Text}}", afmt: "{{cloze:Text}}<br>{{Back Extra}}" },
    })
}

// runs the shared test cases with node:test
function defineTests(test, name, genanki) {
    test(`${name}: guid hash matches Anki/genanki`, () => {
        assert.equal(genanki.ankiHash(["this is front", "this is back"]), "lDf*Q![?,z")
        assert.equal(genanki.ankiHash(["如", "比如"]).length > 0, true)
    })

    test(`${name}: generates a deck with notes, cards and tags`, async () => {
        const m = basicModel(genanki)
        const d = new genanki.Deck(1276438724672, "Test Deck")
        d.addNote(m.note(["this is front", "this is back"], ["tag1", "tag2"]))
        d.addNote(m.note(["only front", ""]))

        const p = new genanki.Package()
        p.addDeck(d)
        p.addDeck(d) // added twice on purpose, must not duplicate notes

        const apkg = await readApkg(await p.generate("uint8array"))
        assert.equal(apkg.notes.length, 2)
        assert.deepEqual(apkg.notes[0], ["lDf*Q![?,z", "this is front\x1fthis is back", "tag1 tag2"])
        // reversed card is only generated when Back is not empty
        assert.deepEqual(apkg.cards.map(c => c[2]), [0, 1, 0])
        assert.equal(apkg.decks["1276438724672"].name, "Test Deck")
        assert.equal(apkg.models["1543634829843"].tmpls.length, 2)
    })

    test(`${name}: generates cloze cards`, async () => {
        const m = clozeModel(genanki)
        const d = new genanki.Deck(1550428389001, "Cloze Deck")
        d.addNote(m.note(["{{c1::Paris}} is the capital of {{c2::France::country}}", ""]))
        d.addNote(m.note(["{{c1,3::multi\nline}} {{c2::b}}", ""]))

        const p = new genanki.Package()
        p.addDeck(d)
        const apkg = await readApkg(await p.generate("arraybuffer"))
        assert.deepEqual(apkg.cards.map(c => c[2]), [0, 1, 0, 2, 1])
        const model = apkg.models["1550428389000"]
        assert.equal(model.type, genanki.MODEL_CLOZE)
        assert.equal("tmpl" in model, false)
        assert.equal(model.tmpls[0].name, "Cloze")
    })

    test(`${name}: adds media files`, async () => {
        const m = basicModel(genanki)
        const d = new genanki.Deck(1, "Media")
        d.addNote(m.note(["image", '<img src="a.png">']))
        const p = new genanki.Package()
        p.addDeck(d)
        p.addMedia(new Uint8Array([1, 2, 3]), "a.png")
        const apkg = await readApkg(await p.generate("uint8array"))
        assert.deepEqual(apkg.media, { 0: "a.png" })
        assert.deepEqual(Array.from(await apkg.zip.file("0").async("uint8array")), [1, 2, 3])
    })

    test(`${name}: uses an sql.js instance passed with setSqlJs`, async () => {
        const SQL = await initSqlJs()
        let created = 0
        const CountingSQL = { Database: class extends SQL.Database { constructor(...a) { super(...a); created++ } } }
        const d = new genanki.Deck(2, "setSqlJs")
        d.addNote(basicModel(genanki).note(["a", "b"]))
        const p = new genanki.Package().setSqlJs(CountingSQL)
        p.addDeck(d)
        await p.generate("uint8array")
        assert.equal(created, 1)
    })

    test(`${name}: writeToFile explains how to save outside the browser`, async () => {
        const p = new genanki.Package()
        await assert.rejects(p.writeToFile("deck.apkg"), /generate\('nodebuffer'\)/)
    })
}

module.exports = { defineTests, readApkg }

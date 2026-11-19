import test from "node:test"
import assert from "node:assert/strict"
import helpers from "./helpers.cjs"
import genanki, { Model, ClozeModel, Deck, Note, Package, setSqlJs } from "genanki-js"

helpers.defineTests(test, "ES module", genanki)

test("ES module: named exports", () => {
    for (const e of [Model, ClozeModel, Deck, Note, Package, setSqlJs]) {
        assert.equal(typeof e, "function")
    }
    assert.equal(Model, genanki.Model)
})

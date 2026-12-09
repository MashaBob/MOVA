import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeWordSearchText} from '../mova-word-search.mjs';
test('Spanish normalization preserves existing behavior',()=>assert.equal(normalizeWordSearchText('¡mañána!'),'MANANA'));
test('Russian normalization preserves Cyrillic, Ё and Й',()=>assert.equal(normalizeWordSearchText('ёлка, май!','ru'),'ЁЛКАМАЙ'));

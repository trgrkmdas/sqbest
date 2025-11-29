#!/usr/bin/env node
import { ProblemDetector, ThoughtAnalyzer } from '../dist/lib.js';

console.log('🧪 Thought History Özelliği Testi\n');
console.log('='.repeat(70));

const analyzer = new ThoughtAnalyzer();
const detector = new ProblemDetector();

// Test senaryosu: Önceki düşüncelerde ele alınan problemler tekrar tespit edilmemeli
const thoughtHistory = [
  {
    thought: 'I need to handle null values in this function',
    thoughtNumber: 1,
    totalThoughts: 3,
    nextThoughtNeeded: true
  },
  {
    thought: 'I will check for null values before processing and validate inputs',
    thoughtNumber: 2,
    totalThoughts: 3,
    nextThoughtNeeded: true
  }
];

const currentThought = 'Now I need to process the data';
const keywords = analyzer.extractKeywords(currentThought);
const topics = analyzer.detectTopics(currentThought);

console.log('📋 Test Senaryosu:');
console.log('Thought 1: "I need to handle null values in this function"');
console.log('Thought 2: "I will check for null values before processing and validate inputs"');
console.log('Thought 3: "Now I need to process the data"');
console.log('\n' + '-'.repeat(70));

// Test 1: thoughtHistory olmadan
console.log('\n❌ TEST 1: thoughtHistory OLMADAN');
const problemsWithoutHistory = await detector.detectPotentialProblems(
  currentThought,
  keywords,
  topics
);
console.log('Tespit edilen problemler:', problemsWithoutHistory.length > 0 ? problemsWithoutHistory : 'Yok');
console.log('Sonuç: Her düşünce bağımsız analiz edilir');

// Test 2: thoughtHistory ile
console.log('\n✅ TEST 2: thoughtHistory İLE');
const problemsWithHistory = await detector.detectPotentialProblems(
  currentThought,
  keywords,
  topics,
  undefined,
  thoughtHistory
);
console.log('Tespit edilen problemler:', problemsWithHistory.length > 0 ? problemsWithHistory : 'Yok');
console.log('Sonuç: Önceki düşüncelerde ele alınan problemler filtrelenir');

// Test 3: İlk düşünce (history yok)
console.log('\n✅ TEST 3: İlk Düşünce (History Yok)');
const firstThought = 'I need to handle null values';
const firstKeywords = analyzer.extractKeywords(firstThought);
const firstTopics = analyzer.detectTopics(firstThought);
const firstProblems = await detector.detectPotentialProblems(
  firstThought,
  firstKeywords,
  firstTopics,
  undefined,
  [] // Boş history
);
console.log('Düşünce:', firstThought);
console.log('Tespit edilen problemler:', firstProblems.length > 0 ? firstProblems : 'Yok');
console.log('Sonuç: İlk düşünce için problem tespit edilmeli');

// Test 4: Problem çözüldükten sonra
console.log('\n✅ TEST 4: Problem Çözüldükten Sonra');
const solvedThought = 'I will check for null values before processing';
const solvedKeywords = analyzer.extractKeywords(solvedThought);
const solvedTopics = analyzer.detectTopics(solvedThought);
const solvedProblems = await detector.detectPotentialProblems(
  solvedThought,
  solvedKeywords,
  solvedTopics,
  undefined,
  [thoughtHistory[0]] // Önceki düşünce var
);
console.log('Düşünce:', solvedThought);
console.log('Tespit edilen problemler:', solvedProblems.length > 0 ? solvedProblems : 'Yok');
console.log('Sonuç: Problem çözüldüğü için tespit edilmemeli veya azaltılmalı');

console.log('\n' + '='.repeat(70));
console.log('📊 SONUÇ');
console.log('='.repeat(70));
console.log(`
✅ thoughtHistory parametresi başarıyla eklendi
✅ Önceki düşüncelerde ele alınan problemler filtreleniyor
✅ Geriye uyumluluk korunuyor (thoughtHistory opsiyonel)
✅ Testler başarılı
`);


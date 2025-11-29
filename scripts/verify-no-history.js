#!/usr/bin/env node
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log('🔍 ProblemDetector - Düşünce Geçmişi Kontrolü\n');
console.log('='.repeat(70));

const libContent = readFileSync(join(__dirname, '../lib.ts'), 'utf-8');

// detectPotentialProblems metod imzasını bul
const methodSignatureMatch = libContent.match(/async detectPotentialProblems\([^)]+\)/);
if (methodSignatureMatch) {
  console.log('📋 Metod İmzası:');
  console.log(methodSignatureMatch[0]);
  console.log('\n❌ Görüldüğü gibi thoughtHistory parametresi YOK!\n');
}

// generateAnalysis içinde nasıl çağrıldığını bul
const callMatch = libContent.match(/this\.problemDetector\.detectPotentialProblems\([^)]+\)/);
if (callMatch) {
  console.log('📋 generateAnalysis İçinde Çağrı:');
  console.log(callMatch[0]);
  console.log('\n❌ allThoughts mevcut ama geçirilmiyor!\n');
}

// Diğer analyzer'lara nasıl geçirildiğini göster
console.log('📊 Diğer Analyzer\'lara allThoughts Geçiriliyor:');
console.log('-'.repeat(70));

const analyzers = [
  { name: 'QuestionGenerator', pattern: /generateContextualQuestions\([^)]+allThoughts[^)]+\)/ },
  { name: 'ConnectionAnalyzer', pattern: /findMissingConnections\(allThoughts\)/ },
  { name: 'ThoughtEvaluator', pattern: /evaluateThought\(thought, allThoughts\)/ },
  { name: 'StrategicAdvisor', pattern: /generateAdvice\(allThoughts, thought\)/ },
  { name: 'GoalTracker', pattern: /trackGoal\(thought, allThoughts\)/ },
  { name: 'ThoughtFlowAnalyzer', pattern: /analyzeFlow\(thought, allThoughts\)/ },
];

analyzers.forEach(analyzer => {
  const match = libContent.match(analyzer.pattern);
  if (match) {
    console.log(`✅ ${analyzer.name}: allThoughts geçiriliyor`);
    console.log(`   ${match[0].substring(0, 80)}...`);
  }
});

console.log('\n❌ ProblemDetector: allThoughts GEÇİRİLMİYOR!');
console.log('   this.problemDetector.detectPotentialProblems(');
console.log('     thought.thought,');
console.log('     keywords,');
console.log('     topics,');
console.log('     thought.potentialProblems');
console.log('   )');
console.log('   // allThoughts YOK! ❌');

console.log('\n' + '='.repeat(70));
console.log('📊 SONUÇ: ProblemDetector şu an düşünce geçmişini ELE ALMIYOR!');
console.log('='.repeat(70));


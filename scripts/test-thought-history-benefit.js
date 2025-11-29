#!/usr/bin/env node
import { ProblemDetector, ThoughtAnalyzer } from '../dist/lib.js';

console.log('🔍 Thought History Parametresinin Kazanımları\n');
console.log('='.repeat(70));

const analyzer = new ThoughtAnalyzer();
const detector = new ProblemDetector();

// Senaryo: Kullanıcı bir problemi önce ele alıyor, sonra tekrar bahsediyor
const scenario1 = {
  name: '📋 SENARYO 1: Null Handling Problemi',
  thoughts: [
    {
      thought: 'I need to handle null values in this function',
      thoughtNumber: 1,
      description: 'Problem tespit edilmeli'
    },
    {
      thought: 'I will check for null values before processing and validate inputs',
      thoughtNumber: 2,
      description: 'Problem çözüldü - tekrar tespit edilmemeli'
    },
    {
      thought: 'Now I need to process the data',
      thoughtNumber: 3,
      description: 'Null handling zaten ele alındı - tekrar tespit edilmemeli'
    }
  ]
};

console.log('\n' + scenario1.name);
console.log('-'.repeat(70));

for (const t of scenario1.thoughts) {
  const keywords = analyzer.extractKeywords(t.thought);
  const topics = analyzer.detectTopics(t.thought);
  
  console.log(`\n💭 Thought ${t.thoughtNumber}: "${t.thought}"`);
  console.log(`   ${t.description}`);
  
  // ŞU ANKİ DURUM: thoughtHistory yok
  const problemsWithoutHistory = await detector.detectPotentialProblems(
    t.thought,
    keywords,
    topics
  );
  
  console.log(`   ❌ ŞU ANKİ DURUM (history yok):`);
  if (problemsWithoutHistory.length > 0) {
    console.log(`      Tespit edilen problemler: ${problemsWithoutHistory.join(', ')}`);
  } else {
    console.log(`      Tespit edilen problem: Yok`);
  }
  
  // DEĞİŞİKLİKTEN SONRA: thoughtHistory ile
  console.log(`   ✅ DEĞİŞİKLİKTEN SONRA (history ile):`);
  if (t.thoughtNumber === 1) {
    console.log(`      İlk düşünce - problem tespit edilmeli`);
  } else {
    // Önceki düşüncelerde null handling ele alınmış mı kontrol et
    const previousThoughts = scenario1.thoughts.slice(0, t.thoughtNumber - 1);
    const nullHandledInHistory = previousThoughts.some(prev => 
      prev.thought.toLowerCase().includes('check for null') ||
      prev.thought.toLowerCase().includes('null') && 
      (prev.thought.toLowerCase().includes('validate') || 
       prev.thought.toLowerCase().includes('check'))
    );
    
    if (nullHandledInHistory) {
      console.log(`      ✅ Önceki düşüncede ele alınmış - TEKRAR TESPİT EDİLMEYECEK`);
      console.log(`      (Önceki düşünceler: ${previousThoughts.map(p => `"${p.thought}"`).join(', ')})`);
    } else {
      console.log(`      Problem tespit edilmeli`);
    }
  }
}

// Senaryo 2: Farklı problemler
const scenario2 = {
  name: '\n📋 SENARYO 2: Birden Fazla Problem',
  thoughts: [
    {
      thought: 'I need to handle errors and validate inputs',
      thoughtNumber: 1,
      problems: ['error handling', 'input validation']
    },
    {
      thought: 'I will add try-catch blocks for error handling',
      thoughtNumber: 2,
      solvedProblems: ['error handling']
    },
    {
      thought: 'I also need to check input parameters',
      thoughtNumber: 3,
      problems: ['input validation'] // Hala çözülmedi
    },
    {
      thought: 'I validate all input parameters before processing',
      thoughtNumber: 4,
      solvedProblems: ['input validation']
    }
  ]
};

console.log('\n' + scenario2.name);
console.log('-'.repeat(70));

for (const t of scenario2.thoughts) {
  const keywords = analyzer.extractKeywords(t.thought);
  const topics = analyzer.detectTopics(t.thought);
  
  console.log(`\n💭 Thought ${t.thoughtNumber}: "${t.thought}"`);
  
  const problems = await detector.detectPotentialProblems(
    t.thought,
    keywords,
    topics
  );
  
  console.log(`   ❌ ŞU ANKİ DURUM: ${problems.length > 0 ? problems.join(', ') : 'Yok'}`);
  
  if (t.solvedProblems) {
    console.log(`   ✅ DEĞİŞİKLİKTEN SONRA:`);
    console.log(`      ${t.solvedProblems.join(', ')} çözüldü - tekrar tespit edilmeyecek`);
  }
}

// Senaryo 3: Duplicate problem detection
const scenario3 = {
  name: '\n📋 SENARYO 3: Duplicate Problem Tespiti',
  thoughts: [
    {
      thought: 'Null handling might be missing',
      thoughtNumber: 1,
      userProblems: ['Null/undefined input handling might be missing']
    },
    {
      thought: 'I also need to check for null values',
      thoughtNumber: 2,
      description: 'Aynı problem tekrar belirtilmiş'
    }
  ]
};

console.log('\n' + scenario3.name);
console.log('-'.repeat(70));

for (const t of scenario3.thoughts) {
  const keywords = analyzer.extractKeywords(t.thought);
  const topics = analyzer.detectTopics(t.thought);
  
  console.log(`\n💭 Thought ${t.thoughtNumber}: "${t.thought}"`);
  
  const problems = await detector.detectPotentialProblems(
    t.thought,
    keywords,
    topics,
    t.userProblems
  );
  
  console.log(`   ❌ ŞU ANKİ DURUM: ${problems.length > 0 ? problems.join(', ') : 'Yok'}`);
  
  if (t.thoughtNumber === 2) {
    console.log(`   ✅ DEĞİŞİKLİKTEN SONRA:`);
    console.log(`      Önceki düşüncede zaten belirtilmiş - duplicate olarak işaretlenecek`);
  }
}

console.log('\n' + '='.repeat(70));
console.log('📊 ÖZET: Kazanımlar');
console.log('='.repeat(70));
console.log(`
✅ KAZANIM 1: Tekrar Tespit Önleme
   - Önceki düşüncelerde ele alınan problemleri tekrar tespit etmez
   - Daha temiz ve odaklı problem listesi
   - Kullanıcıya gereksiz uyarı vermez

✅ KAZANIM 2: Context-Aware Problem Detection
   - Düşünce geçmişini dikkate alır
   - Problemlerin zaman içindeki gelişimini takip eder
   - Daha akıllı ve bağlama duyarlı tespit

✅ KAZANIM 3: Duplicate Problem Detection
   - Aynı problemin birden fazla düşüncede belirtilip belirtilmediğini tespit eder
   - Gereksiz tekrarları önler

✅ KAZANIM 4: Diğer Analyzer'larla Tutarlılık
   - ConnectionAnalyzer, ThoughtEvaluator gibi diğer analyzer'larla aynı pattern
   - Kod tutarlılığı ve bakım kolaylığı

✅ KAZANIM 5: Daha İyi Kullanıcı Deneyimi
   - Kullanıcıya sadece gerçekten ele alınmamış problemleri gösterir
   - Daha az gürültü, daha fazla sinyal
`);


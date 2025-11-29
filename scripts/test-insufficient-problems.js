#!/usr/bin/env node
import { ThoughtAnalyzer, ProblemDetector } from '../dist/lib.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function run() {
  const analyzer = new ThoughtAnalyzer();
  const detector = new ProblemDetector(); // Semantic analyzer olmadan test ediyoruz

  const thought = 'I need to handle null values in this function';
  const keywords = analyzer.extractKeywords(thought);
  const topics = analyzer.detectTopics(thought);

  console.log('🧪 Yetersiz Problem Tespiti Testi\n');
  console.log('Test düşüncesi:', thought);
  console.log('Keywords:', keywords);
  console.log('Topics:', topics);
  console.log('\n' + '='.repeat(60) + '\n');

  const testCases = [
    {
      name: '✅ TEST 1: Yeterli problem (otomatik tespit YAPILMAMALI)',
      userProblems: ['Null/undefined input handling might be missing in edge cases'],
      expectedAutoDetect: false,
      description: '15+ karakter, anlamlı açıklama'
    },
    {
      name: '❌ TEST 2: Çok kısa problem (otomatik tespit YAPILMALI)',
      userProblems: ['problem'],
      expectedAutoDetect: true,
      description: '15 karakterden kısa'
    },
    {
      name: '❌ TEST 3: Sadece genel kelimeler (otomatik tespit YAPILMALI)',
      userProblems: ['problem', 'hata'],
      expectedAutoDetect: true,
      description: 'Sadece genel kelimeler içeriyor'
    },
    {
      name: '❌ TEST 4: Boş string\'ler (otomatik tespit YAPILMALI)',
      userProblems: ['', '   '],
      expectedAutoDetect: true,
      description: 'Boş veya sadece boşluk içeriyor'
    },
    {
      name: '❌ TEST 5: Çok kısa genel kelime (otomatik tespit YAPILMALI)',
      userProblems: ['hata var'],
      expectedAutoDetect: true,
      description: 'Sadece genel kelimeler, 15 karakterden kısa'
    },
    {
      name: '✅ TEST 6: Yeterli problem - uzun açıklama (otomatik tespit YAPILMAMALI)',
      userProblems: ['Error handling might be incomplete when network requests fail'],
      expectedAutoDetect: false,
      description: '15+ karakter, detaylı açıklama'
    },
    {
      name: '❌ TEST 7: Problem yok (otomatik tespit YAPILMALI)',
      userProblems: undefined,
      expectedAutoDetect: true,
      description: 'Kullanıcı problem belirtmemiş'
    },
    {
      name: '❌ TEST 8: Boş array (otomatik tespit YAPILMALI)',
      userProblems: [],
      expectedAutoDetect: true,
      description: 'Boş array'
    }
  ];

  let passedTests = 0;
  let failedTests = 0;

  for (const testCase of testCases) {
    console.log(testCase.name);
    console.log('Kullanıcı problemleri:', testCase.userProblems || 'Yok');
    console.log('Açıklama:', testCase.description);
    
    const problems = await detector.detectPotentialProblems(
      thought,
      keywords,
      topics,
      testCase.userProblems
    );

    const hasAutoDetected = problems.length > 0;
    const testPassed = hasAutoDetected === testCase.expectedAutoDetect;

    console.log('Otomatik tespit yapıldı mı?', hasAutoDetected ? '✅ EVET' : '❌ HAYIR');
    console.log('Beklenen:', testCase.expectedAutoDetect ? 'EVET' : 'HAYIR');
    console.log('Tespit edilen problemler:', problems.length > 0 ? problems : 'Yok');
    
    if (testPassed) {
      console.log('✅ TEST BAŞARILI\n');
      passedTests++;
    } else {
      console.log('❌ TEST BAŞARISIZ\n');
      failedTests++;
    }
    console.log('-'.repeat(60) + '\n');
  }

  console.log('\n' + '='.repeat(60));
  console.log('📊 TEST SONUÇLARI');
  console.log('='.repeat(60));
  console.log(`✅ Başarılı: ${passedTests}`);
  console.log(`❌ Başarısız: ${failedTests}`);
  console.log(`📈 Toplam: ${testCases.length}`);
  console.log(`🎯 Başarı Oranı: ${((passedTests / testCases.length) * 100).toFixed(1)}%`);
  
  if (failedTests > 0) {
    console.log('\n❌ Bazı testler başarısız oldu!');
    process.exit(1);
  } else {
    console.log('\n✅ Tüm testler başarılı!');
    process.exit(0);
  }
}

run().catch(err => {
  console.error('❌ Test hatası:', err);
  process.exit(1);
});


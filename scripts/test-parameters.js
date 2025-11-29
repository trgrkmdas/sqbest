#!/usr/bin/env node
import { ProblemDetector, ThoughtAnalyzer } from '../dist/lib.js';

console.log('📋 ProblemDetector Parametreleri Testi\n');
console.log('='.repeat(60));

// Test 1: Tüm zorunlu parametrelerle
console.log('\n✅ TEST 1: Tüm zorunlu parametrelerle çağırma');
try {
  const detector = new ProblemDetector();
  const analyzer = new ThoughtAnalyzer();
  const thought = 'I need to handle null values';
  const keywords = analyzer.extractKeywords(thought);
  const topics = analyzer.detectTopics(thought);
  
  const problems = await detector.detectPotentialProblems(thought, keywords, topics);
  console.log('✅ Başarılı! Tespit edilen problemler:', problems);
} catch (error) {
  console.log('❌ Hata:', error.message);
}

// Test 2: Opsiyonel parametre ile (userProvidedProblems)
console.log('\n✅ TEST 2: Opsiyonel parametre ile (yeterli problem)');
try {
  const detector = new ProblemDetector();
  const analyzer = new ThoughtAnalyzer();
  const thought = 'I need to handle null values';
  const keywords = analyzer.extractKeywords(thought);
  const topics = analyzer.detectTopics(thought);
  
  const problems = await detector.detectPotentialProblems(
    thought, 
    keywords, 
    topics, 
    ['Null/undefined input handling might be missing in edge cases'] // Opsiyonel parametre
  );
  console.log('✅ Başarılı! Tespit edilen problemler:', problems);
  console.log('   (Yeterli problem verildiği için otomatik tespit yapılmadı)');
} catch (error) {
  console.log('❌ Hata:', error.message);
}

// Test 3: Opsiyonel parametre ile (yetersiz problem - otomatik tespit yapılmalı)
console.log('\n✅ TEST 3: Opsiyonel parametre ile (yetersiz problem)');
try {
  const detector = new ProblemDetector();
  const analyzer = new ThoughtAnalyzer();
  const thought = 'I need to handle null values';
  const keywords = analyzer.extractKeywords(thought);
  const topics = analyzer.detectTopics(thought);
  
  const problems = await detector.detectPotentialProblems(
    thought, 
    keywords, 
    topics, 
    ['problem'] // Yetersiz problem - otomatik tespit yapılmalı
  );
  console.log('✅ Başarılı! Tespit edilen problemler:', problems);
  console.log('   (Yetersiz problem verildiği için otomatik tespit yapıldı)');
} catch (error) {
  console.log('❌ Hata:', error.message);
}

// Test 4: Constructor'da opsiyonel semanticAnalyzer
console.log('\n✅ TEST 4: Constructor - semanticAnalyzer olmadan');
try {
  const detector1 = new ProblemDetector(); // Opsiyonel parametre yok
  console.log('✅ Başarılı! ProblemDetector semanticAnalyzer olmadan oluşturuldu');
} catch (error) {
  console.log('❌ Hata:', error.message);
}

console.log('\n✅ TEST 5: Constructor - semanticAnalyzer ile');
try {
  const mockSemantic = {
    isEnabled: () => true,
    calculateSimilarity: async () => 0.5
  };
  const detector2 = new ProblemDetector(mockSemantic); // Opsiyonel parametre var
  console.log('✅ Başarılı! ProblemDetector semanticAnalyzer ile oluşturuldu');
} catch (error) {
  console.log('❌ Hata:', error.message);
}

// Test 6: Eksik zorunlu parametreler (hata vermeli)
console.log('\n❌ TEST 6: Eksik zorunlu parametreler (hata bekleniyor)');
try {
  const detector = new ProblemDetector();
  // @ts-ignore - Test için kasıtlı olarak eksik parametre
  const problems = await detector.detectPotentialProblems('test');
  console.log('❌ Beklenmeyen: Hata vermedi!');
} catch (error) {
  console.log('✅ Beklenen hata alındı:', error.message);
}

console.log('\n' + '='.repeat(60));
console.log('📊 PARAMETRE ÖZETİ');
console.log('='.repeat(60));
console.log(`
🔴 ZORUNLU PARAMETRELER:
   1. thought: string
      - Analiz edilecek düşünce metni
      - Örnek: "I need to handle null values"
   
   2. keywords: string[]
      - Düşünceden çıkarılan anahtar kelimeler
      - Örnek: ["null", "handle", "function"]
   
   3. topics: string[]
      - Düşünceden tespit edilen konular
      - Örnek: ["null_handling", "function_analysis"]

🟢 OPSİYONEL PARAMETRELER:
   4. userProvidedProblems?: string[]
      - Kullanıcının belirttiği problemler
      - Eğer yeterli bilgi içeriyorsa, otomatik tespit yapılmaz
      - Eğer yetersizse (çok kısa/genel), otomatik tespit yapılır
      - Örnek: ["Null/undefined input handling might be missing"]

CONSTRUCTOR PARAMETRELERİ:
   - semanticAnalyzer?: SemanticAnalyzer
     - Opsiyonel semantic analyzer instance
     - Verilmezse sadece keyword-based detection kullanılır
     - Verilirse hem keyword hem semantic detection kullanılır

DÖNÜŞ DEĞERİ:
   - Promise<string[]>
     - Tespit edilen problemlerin listesi (maksimum 5)
     - Örnek: ["Null/undefined input handling might be missing"]
`);


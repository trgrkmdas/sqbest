import { SemanticAnalyzer } from '../../lib.js';

/**
 * Mock SemanticAnalyzer for testing
 * Simulates semantic analysis without requiring @xenova/transformers
 */
export class MockSemanticAnalyzer extends SemanticAnalyzer {
  private mockSimilarities: Map<string, number> = new Map();
  private mockContradictions: Map<string, boolean> = new Map();
  private shouldFail = false;

  constructor() {
    super();
    // Override enabled to true for testing
    (this as any).enabled = true;
  }

  /**
   * Set mock similarity for two texts
   */
  setMockSimilarity(text1: string, text2: string, similarity: number): void {
    const key = this.getKey(text1, text2);
    this.mockSimilarities.set(key, similarity);
  }

  /**
   * Set mock contradiction for two texts
   */
  setMockContradiction(text1: string, text2: string, isContradiction: boolean): void {
    const key = this.getKey(text1, text2);
    this.mockContradictions.set(key, isContradiction);
  }

  /**
   * Make semantic analysis fail (for error testing)
   */
  setShouldFail(shouldFail: boolean): void {
    this.shouldFail = shouldFail;
  }

  /**
   * Get cache key for two texts
   */
  private getKey(text1: string, text2: string): string {
    return `${text1}|||${text2}`;
  }

  /**
   * Override calculateSimilarity to use mock data
   */
  async calculateSimilarity(text1: string, text2: string): Promise<number | null> {
    if (this.shouldFail) {
      return null;
    }

    const key = this.getKey(text1, text2);
    const reverseKey = this.getKey(text2, text1);

    // Check both directions
    if (this.mockSimilarities.has(key)) {
      return this.mockSimilarities.get(key)!;
    }
    if (this.mockSimilarities.has(reverseKey)) {
      return this.mockSimilarities.get(reverseKey)!;
    }

    // Default: calculate simple similarity based on common words
    const words1 = new Set(text1.toLowerCase().split(/\W+/).filter(w => w.length > 3));
    const words2 = new Set(text2.toLowerCase().split(/\W+/).filter(w => w.length > 3));
    
    const intersection = new Set([...words1].filter(x => words2.has(x)));
    const union = new Set([...words1, ...words2]);
    
    const similarity = intersection.size / union.size;
    return Math.max(0, Math.min(1, similarity));
  }

  /**
   * Override detectContradiction to use mock data
   */
  async detectContradiction(text1: string, text2: string): Promise<{
    isContradiction: boolean;
    confidence: number;
    reason: string;
  } | null> {
    if (this.shouldFail) {
      return null;
    }

    const key = this.getKey(text1, text2);
    const reverseKey = this.getKey(text2, text1);

    // Check mock data
    if (this.mockContradictions.has(key) || this.mockContradictions.has(reverseKey)) {
      const isContradiction = this.mockContradictions.get(key) ?? this.mockContradictions.get(reverseKey) ?? false;
      const similarity = await this.calculateSimilarity(text1, text2);
      return {
        isContradiction,
        confidence: similarity ?? 0.8,
        reason: isContradiction ? 'Mock contradiction detected' : 'No contradiction in mock data',
      };
    }

    // Default: check for explicit contradiction patterns
    const lowerText1 = text1.toLowerCase();
    const lowerText2 = text2.toLowerCase();

    const contradictionPatterns = [
      { pattern1: /\b(should|must|always|never)\s+/, pattern2: /\b(should|must)\s+not\b/ },
      { pattern1: /\b(is|are)\s+(true|correct|right)\b/, pattern2: /\b(is|are)\s+(false|wrong|incorrect)\b/ },
    ];

    for (const { pattern1, pattern2 } of contradictionPatterns) {
      if ((pattern1.test(lowerText1) && pattern2.test(lowerText2)) ||
          (pattern1.test(lowerText2) && pattern2.test(lowerText1))) {
        const similarity = await this.calculateSimilarity(text1, text2);
        return {
          isContradiction: true,
          confidence: (similarity ?? 0.7) * 0.9,
          reason: 'Contradiction pattern detected',
        };
      }
    }

    return {
      isContradiction: false,
      confidence: 0.5,
      reason: 'No contradiction detected',
    };
  }

  /**
   * Override findSemanticConnections
   */
  async findSemanticConnections(thoughts: any[]): Promise<Array<{
    thought1: number;
    thought2: number;
    similarity: number;
    relationship: string;
  }>> {
    if (this.shouldFail || thoughts.length < 2) {
      return [];
    }

    const connections: Array<{
      thought1: number;
      thought2: number;
      similarity: number;
      relationship: string;
    }> = [];

    for (let i = 0; i < thoughts.length; i++) {
      for (let j = i + 1; j < thoughts.length; j++) {
        const similarity = await this.calculateSimilarity(
          thoughts[i].thought,
          thoughts[j].thought
        );

        if (similarity !== null && similarity > 0.6) {
          let relationship = 'related';
          if (similarity > 0.9) {
            relationship = 'very_similar';
          } else if (similarity > 0.8) {
            relationship = 'similar';
          }

          connections.push({
            thought1: thoughts[i].thoughtNumber,
            thought2: thoughts[j].thoughtNumber,
            similarity,
            relationship,
          });
        }
      }
    }

    connections.sort((a, b) => b.similarity - a.similarity);
    return connections.slice(0, 5);
  }

  /**
   * Override isEnabled
   */
  isEnabled(): boolean {
    return !this.shouldFail;
  }
}


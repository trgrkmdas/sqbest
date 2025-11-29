/**
 * Type definitions for @xenova/transformers
 * These types are used for optional dependency handling
 * 
 * Note: This is a type-only declaration file. The actual package
 * may or may not be installed at runtime.
 */
declare module '@xenova/transformers' {
  /**
   * Options for feature extraction pipeline
   */
  export interface FeatureExtractionOptions {
    pooling?: 'mean' | 'max' | 'cls';
    normalize?: boolean;
  }

  /**
   * Result from feature extraction pipeline
   */
  export interface FeatureExtractionResult {
    data: Float32Array | number[];
  }

  /**
   * Feature extraction pipeline function type
   * Can process single text or array of texts
   */
  export type FeatureExtractionPipeline = (
    text: string | string[],
    options?: FeatureExtractionOptions
  ) => Promise<FeatureExtractionResult>;

  /**
   * Pipeline factory function
   * Creates a pipeline for the specified task and model
   */
  export function pipeline(
    task: 'feature-extraction',
    model: string
  ): Promise<FeatureExtractionPipeline>;
}


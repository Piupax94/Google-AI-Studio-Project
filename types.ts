export enum AppState {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR'
}

export interface ObjectMetrics {
  complexity: number;
  metallic: number;
  roughness: number;
  geometric: number;
  organic: number;
}

export interface AnalysisResult {
  name: string; // Short title of the object
  category: 'Simple Accessory' | 'Standard Prop' | 'Complex Weapon' | 'High-Fidelity Asset';
  description: string;
  modeling_notes: string; // Specific notes for the 3D artist
  estimated_hours: number;
  metrics: ObjectMetrics;
}

export type PipelineStatus = 'pending' | 'approved' | 'in_development' | 'completed' | 'paid';

export interface HistoryItem {
  id: number;
  image: string; // Main thumbnail
  analysis: AnalysisResult;
  timestamp: number;
  status: PipelineStatus;
  actualCost: string; 
  
  // Product Specs (Added for Product List flow)
  brand?: string;
  producer?: string;
  producerUrl?: string;
  referenceImages?: string[]; // Array of base64 strings for angles
  
  // Developer Output
  finalModel?: string; // Filename or base64 of the final model
}
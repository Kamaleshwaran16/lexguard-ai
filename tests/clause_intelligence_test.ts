import fs from 'fs';
import path from 'path';
import { getLLMProvider } from '../src/lib/ai/provider';
import { ClauseCategory, ClauseType } from '../src/types';

interface GoldClause {
  id: string;
  category: ClauseCategory;
  clauseType: ClauseType;
  rawText: string;
  attributes: Record<string, boolean>;
}

async function runClauseIntelligenceEvaluation() {
  console.log('🤖 Running LexGuard AI Phase 5 Clause Intelligence Benchmark Evaluation...\n');

  const datasetPath = path.join(process.cwd(), 'tests', 'fixtures', 'gold_clause_dataset.json');
  if (!fs.existsSync(datasetPath)) {
    console.error(`❌ Gold dataset not found at ${datasetPath}`);
    process.exit(1);
  }

  const goldClauses: GoldClause[] = JSON.parse(fs.readFileSync(datasetPath, 'utf8'));
  console.log(`Loaded ${goldClauses.length} gold benchmark clauses.`);

  const provider = await getLLMProvider('mock'); // Use mock provider for deterministic evaluation
  console.log(`Using AI Provider: ${provider.id} (Model: ${provider.modelName})\n`);

  let validSchemaCount = 0;
  let correctCategoryCount = 0;
  let correctTypeCount = 0;
  let totalPromptTokens = 0;
  let totalCompletionTokens = 0;
  let totalDurationMs = 0;

  const categoryConfusion: Record<string, Record<string, number>> = {};
  const misclassifications: Array<{ id: string; rawText: string; expected: string; predicted: string }> = [];

  // Attribute metrics aggregators
  let attrTruePositives = 0;
  let attrFalsePositives = 0;
  let attrFalseNegatives = 0;

  const categoryStats: Record<string, { tp: number; fp: number; fn: number }> = {};

  for (const clause of goldClauses) {
    if (!categoryStats[clause.category]) {
      categoryStats[clause.category] = { tp: 0, fp: 0, fn: 0 };
    }

    try {
      const res = await provider.analyzeClause({
        clauseId: clause.id,
        rawText: clause.rawText,
      });

      validSchemaCount++;
      totalPromptTokens += res.promptTokens || 0;
      totalCompletionTokens += res.completionTokens || 0;
      totalDurationMs += res.durationMs;

      const predCat = res.output.category;
      const predType = res.output.clauseType;

      // Track confusion matrix
      if (!categoryConfusion[clause.category]) {
        categoryConfusion[clause.category] = {};
      }
      categoryConfusion[clause.category][predCat] = (categoryConfusion[clause.category][predCat] || 0) + 1;

      // Category Accuracy
      if (predCat === clause.category) {
        correctCategoryCount++;
        categoryStats[clause.category].tp++;
      } else {
        misclassifications.push({
          id: clause.id,
          rawText: clause.rawText,
          expected: clause.category,
          predicted: predCat,
        });
        categoryStats[clause.category].fn++;
        if (!categoryStats[predCat]) {
          categoryStats[predCat] = { tp: 0, fp: 0, fn: 0 };
        }
        categoryStats[predCat].fp++;
      }

      // Clause Type Accuracy
      if (predType === clause.clauseType) {
        correctTypeCount++;
      }

      // Attribute metrics calculation
      Object.keys(clause.attributes).forEach((attrKey) => {
        const expectedVal = clause.attributes[attrKey];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const predVal = (res.output.attributes as any)[attrKey];

        if (expectedVal && predVal) attrTruePositives++;
        if (!expectedVal && predVal) attrFalsePositives++;
        if (expectedVal && !predVal) attrFalseNegatives++;
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Evaluation failed';
      console.error(`❌ Clause ${clause.id} failed schema validation: ${msg}`);
    }
  }

  // Calculate actual overall metrics
  const total = goldClauses.length;
  const schemaValidityRate = (validSchemaCount / total) * 100;
  const categoryAccuracy = (correctCategoryCount / total) * 100;
  const typeAccuracy = (correctTypeCount / total) * 100;

  // Calculate Category Macro Precision, Recall, F1
  let sumPrecision = 0;
  let sumRecall = 0;
  let sumF1 = 0;
  const activeCategories = Object.keys(categoryStats);

  activeCategories.forEach((cat) => {
    const { tp, fp, fn } = categoryStats[cat];
    const prec = tp + fp > 0 ? tp / (tp + fp) : 0;
    const rec = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = prec + rec > 0 ? (2 * prec * rec) / (prec + rec) : 0;
    sumPrecision += prec;
    sumRecall += rec;
    sumF1 += f1;
  });

  const macroPrecision = activeCategories.length > 0 ? sumPrecision / activeCategories.length : 0;
  const macroRecall = activeCategories.length > 0 ? sumRecall / activeCategories.length : 0;
  const macroF1 = activeCategories.length > 0 ? sumF1 / activeCategories.length : 0;

  // Attribute Precision, Recall, F1
  const attrPrecision = attrTruePositives + attrFalsePositives > 0 ? attrTruePositives / (attrTruePositives + attrFalsePositives) : 0;
  const attrRecall = attrTruePositives + attrFalseNegatives > 0 ? attrTruePositives / (attrTruePositives + attrFalseNegatives) : 0;
  const attrF1 = attrPrecision + attrRecall > 0 ? (2 * attrPrecision * attrRecall) / (attrPrecision + attrRecall) : 0;

  console.log('----------------------------------------------------');
  console.log('📊 ACTUAL PHASE 5 BENCHMARK EVALUATION RESULTS');
  console.log('----------------------------------------------------');
  console.log(`Gold Clauses Evaluated : ${total}`);
  console.log(`Schema Validity Rate   : ${schemaValidityRate.toFixed(2)}% (${validSchemaCount}/${total})`);
  console.log(`Category Accuracy      : ${categoryAccuracy.toFixed(2)}% (${correctCategoryCount}/${total})`);
  console.log(`Category Macro F1      : ${(macroF1 * 100).toFixed(2)}% (Precision: ${(macroPrecision * 100).toFixed(2)}%, Recall: ${(macroRecall * 100).toFixed(2)}%)`);
  console.log(`Clause Type Accuracy   : ${typeAccuracy.toFixed(2)}% (${correctTypeCount}/${total})`);
  console.log(`Attribute Micro F1     : ${(attrF1 * 100).toFixed(2)}% (Precision: ${(attrPrecision * 100).toFixed(2)}%, Recall: ${(attrRecall * 100).toFixed(2)}%)`);
  console.log(`Total Tokens Used      : ${totalPromptTokens + totalCompletionTokens} (Prompt: ${totalPromptTokens}, Completion: ${totalCompletionTokens})`);
  console.log(`Average Latency        : ${(totalDurationMs / total).toFixed(1)} ms / clause\n`);

  console.log('----------------------------------------------------');
  console.log('🔲 CATEGORY CONFUSION MATRIX SUMMARY');
  console.log('----------------------------------------------------');
  console.table(categoryConfusion);

  console.log('\n----------------------------------------------------');
  console.log('⚠️ MISCLASSIFICATION ERROR ANALYSIS');
  console.log('----------------------------------------------------');
  if (misclassifications.length === 0) {
    console.log('Zero misclassifications observed in gold evaluation run!\n');
  } else {
    misclassifications.forEach((m) => {
      console.log(`[${m.id}] Expected: ${m.expected} | Predicted: ${m.predicted}`);
      console.log(`      Snippet: "${m.rawText.slice(0, 70)}..."`);
    });
  }

  // Assert minimum schema validity rate
  if (schemaValidityRate < 95) {
    console.error('❌ Schema validity rate below 95% target threshold!');
    process.exit(1);
  }
}

runClauseIntelligenceEvaluation().catch((err) => {
  console.error('Evaluation run failed:', err);
  process.exit(1);
});

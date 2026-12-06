import { aiService } from "../../services/ai/aiService.js";

// POST /api/ai/preview-analysis
export const previewAiAnalysis = async (req, res) => {
  try {
    const { description = '', category = 'Other', location = '' } = req.body;
    if (typeof description !== 'string' || description.length > 3000) {
      return res.status(400).json({
        success: false,
        message: 'Description must be a string of at most 3000 characters.'
      });
    }

    const [llmResult, cvResult] = await Promise.all([
      aiService.analyzeWithLLM({ description, category, location }),
      aiService.detectObjects([], category)
    ]);

    return res.status(200).json({
      success: true,
      data: {
        aiGeneratedDescription: llmResult.structuredProblemStatement,
        generatedProblemStatement: llmResult.structuredProblemStatement,
        summary: llmResult.summary,
        extractedDetails: llmResult.extractedDetails,
        detectedObjects: cvResult.detectedObjects,
        confidence: cvResult.confidence,
        predictedCategory: llmResult.suggestedCategory || category,
        predictedUrgency: llmResult.suggestedUrgency || 'Medium',
        department: llmResult.suggestedDepartment || { id: 'railway', code: 'RLY', name: 'Railway Department' },
        correctionsApplied: llmResult.correctionsApplied,
        provider: llmResult.provider
      }
    });
  } catch (error) {
    console.error('[previewAiAnalysis Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

// POST /api/ai/transcribe
export const transcribeAudio = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No audio recording provided. Please speak into the microphone.'
      });
    }

    const audioPath = req.file.path;
    const mimeType = req.file.mimetype;

    // 1. Accurately transcribe and translate audio using OpenAI Whisper
    const result = await aiService.transcribeAudio(audioPath, mimeType);
    const spokenText = (result.text || '').trim();

    let structuredStatement = spokenText;
    let summary = spokenText;
    let category = 'Other';
    let urgency = 'Medium';
    let department = null;
    let extractedDetails = null;

    // 2. Convert raw transcribed speech into an accurate, structured problem statement
    if (spokenText) {
      try {
        const textForAnalysis = result.translatedText || spokenText;
        const analysis = await aiService.analyzeWithLLM({
          description: textForAnalysis,
          category: req.body?.category || 'Other',
          location: req.body?.location || ''
        });

        if (analysis) {
          structuredStatement = analysis.structuredProblemStatement || spokenText;
          summary = analysis.summary || spokenText;
          category = analysis.suggestedCategory || 'Other';
          urgency = analysis.suggestedUrgency || 'Medium';
          department = analysis.suggestedDepartment || null;
          extractedDetails = analysis.extractedDetails || null;
        }
      } catch (err) {
        console.warn('[transcribeAudio] AI problem statement structuring warning:', err.message);
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        text: spokenText,
        rawText: spokenText,
        translatedText: result.translatedText || spokenText,
        structuredProblemStatement: structuredStatement,
        summary,
        suggestedCategory: category,
        suggestedUrgency: urgency,
        suggestedDepartment: department,
        extractedDetails,
        language: result.language || 'auto',
        model: result.model || 'OpenAI Whisper',
        provider: result.provider || 'OpenAI Whisper'
      }
    });
  } catch (error) {
    console.error('[transcribeAudio Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

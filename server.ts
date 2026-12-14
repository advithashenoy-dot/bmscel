import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add a valid key in Settings > Secrets to enable AI event recommendations.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.post('/api/recommendations', async (req, res) => {
  try {
    const { student, events, pastEventTitles, currentActivityPoints } = req.body ?? {};
    if (!student || !Array.isArray(events) || events.length === 0) {
      res.status(400).json({ error: 'Student profile and upcoming events are required.' });
      return;
    }

    const ai = getGeminiClient();

    const compactStudent = {
      name: String(student.name ?? '').slice(0, 80),
      department: String(student.department ?? '').slice(0, 80),
      majorGroup: String(student.majorGroup ?? '').slice(0, 80),
      semester: Number(student.semester ?? 4),
      skills: Array.isArray(student.skills) ? student.skills.slice(0, 12) : [],
      interests: Array.isArray(student.interests) ? student.interests.slice(0, 12) : [],
      currentActivityPoints: Number(currentActivityPoints ?? 0),
      activityPointsTarget: Number(student.activityPointsTarget ?? 100),
      pastEventTitles: Array.isArray(pastEventTitles) ? pastEventTitles.slice(0, 8) : [],
    };

    const compactEvents = events.slice(0, 12).map((ev: Record<string, unknown>) => ({
      id: String(ev.id ?? ''),
      title: String(ev.title ?? '').slice(0, 120),
      category: String(ev.category ?? ''),
      department: String(ev.department ?? ''),
      activityPoints: Number(ev.activityPoints ?? 0),
      skillTags: Array.isArray(ev.skillTags) ? ev.skillTags.slice(0, 8) : [],
      interestTags: Array.isArray(ev.interestTags) ? ev.interestTags.slice(0, 8) : [],
      description: String(ev.description ?? '').slice(0, 220),
    }));

    const prompt = `Rank the top 3 upcoming campus events at B.M.S. College of Engineering (BMSCE), Basavanagudi, Bengaluru for this student based on their department, specialization, skills, past event participation, and VTU/AICTE 100-point activity goal. Return concise, practical rationales and specific skill benefits.\n\nStudent Profile:\n${JSON.stringify(compactStudent)}\n\nUpcoming Events:\n${JSON.stringify(compactEvents)}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          'You are a faculty academic advisor at B.M.S. College of Engineering (BMSCE), Basavanagudi, Bengaluru. Recommend the best-fitting upcoming campus events strictly using the provided event IDs. Keep each rationale under 24 words and each skillBenefit under 14 words.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  eventId: { type: Type.STRING },
                  matchScore: { type: Type.INTEGER },
                  rationale: { type: Type.STRING },
                  skillBenefit: { type: Type.STRING },
                },
                required: ['eventId', 'matchScore', 'rationale', 'skillBenefit'],
              },
            },
          },
          required: ['recommendations'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Gemini returned an empty recommendation payload.' });
      return;
    }

    const parsed = JSON.parse(rawText) as {
      recommendations?: Array<{
        eventId: string;
        matchScore: number;
        rationale: string;
        skillBenefit: string;
      }>;
    };

    const validIds = new Set(compactEvents.map((e: { id: string }) => e.id));
    const filtered = (parsed.recommendations ?? [])
      .filter((item) => validIds.has(item.eventId))
      .slice(0, 3);

    res.json({ recommendations: filtered });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to generate AI recommendations.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT ?? 3000);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`BMSCE Basavanagudi Campus Portal server listening on port ${port}`);
  });
}

startServer();

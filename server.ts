import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BASE64_BYTES = 10 * 1024 * 1024; // ~10 MB image payload limit

type DesignSheetCategory =
  | 'floor_plan'
  | 'section'
  | 'elevation'
  | 'roof_plan'
  | 'structural_detail'
  | 'schedule';

interface ExtractRequestBody {
  imageDataUrl?: unknown;
  sheetCategory?: unknown;
  levelLabel?: unknown;
  scopeTag?: unknown;
  defaultWallHeightM?: unknown;
  unitPreference?: unknown;
  unitOverride?: unknown;
}

const VALID_CATEGORIES = new Set<DesignSheetCategory>([
  'floor_plan',
  'section',
  'elevation',
  'roof_plan',
  'structural_detail',
  'schedule',
]);

function normalizeCategory(raw: unknown): DesignSheetCategory {
  if (typeof raw === 'string' && VALID_CATEGORIES.has(raw as DesignSheetCategory)) {
    return raw as DesignSheetCategory;
  }
  return 'floor_plan';
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

function parseDataUrl(raw: string): { mimeType: string; base64Data: string } | null {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\r\n]+)$/.exec(raw.trim());
  if (!match) return null;
  const mimeType = match[1];
  const base64Data = match[2].replace(/\s+/g, '');
  if (!ALLOWED_MIME_TYPES.has(mimeType)) return null;
  const approxBytes = Math.floor((base64Data.length * 3) / 4);
  if (approxBytes <= 0 || approxBytes > MAX_BASE64_BYTES) return null;
  return { mimeType, base64Data };
}

const PLAN_EXTRACTION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    detectedUnit: {
      type: Type.STRING,
      description:
        "Original drawing unit detected on this sheet: 'mm', 'cm', 'm', 'ft_in', or 'unknown'.",
    },
    unitConfidence: {
      type: Type.STRING,
      description: "Confidence in detected drawing unit: 'high', 'medium', or 'low'.",
    },
    unitConfidenceReason: {
      type: Type.STRING,
      description:
        'Short explanation of how the unit was detected (e.g., "Dimensions printed as 3600, 4200, 900x2100mm").',
    },
    overallLengthM: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Overall exterior building/roof length in meters if legible, else null.',
    },
    overallWidthM: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Overall exterior building/roof width in meters if legible, else null.',
    },
    footprintAreaM2: {
      type: Type.NUMBER,
      nullable: true,
      description:
        'Total floor or roof footprint area in square meters if noted or reliably computable, else null.',
    },
    footprintNote: {
      type: Type.STRING,
      description: 'Concise summary of the sheet scale, title block, or overall dimensions.',
    },
    warnings: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'List of any blurry labels, missing dimension strings, or assumptions made while reading the sheet.',
    },
    walls: {
      type: Type.ARRAY,
      description: 'Populated primarily for Floor Plans; empty array if not applicable.',
      items: {
        type: Type.OBJECT,
        properties: {
          idLabel: {
            type: Type.STRING,
            description:
              "Clear engineering label for wall group or segment, e.g., 'External Front/Rear Walls' or 'Living/Bedroom Partition'.",
          },
          rawReadText: {
            type: Type.STRING,
            description: "Exact dimension text read from the plan, e.g., '4200 + 3600 mm'.",
          },
          lengthM: {
            type: Type.NUMBER,
            description: 'Total length of this wall segment/group in meters (positive number).',
          },
          wallRole: {
            type: Type.STRING,
            description: "One of 'external', 'internal', or 'partition'.",
          },
          blockThicknessGuess: {
            type: Type.STRING,
            description:
              "Wall thickness guess: '9inch_hollow', '9inch_solid', '6inch_hollow', '5inch', or 'unknown'.",
          },
          isUnclearOrEstimated: {
            type: Type.BOOLEAN,
            description: 'True if blurry, missing, or visually estimated.',
          },
          note: {
            type: Type.STRING,
            description: 'Short context note.',
          },
        },
        required: [
          'idLabel',
          'rawReadText',
          'lengthM',
          'wallRole',
          'blockThicknessGuess',
          'isUnclearOrEstimated',
          'note',
        ],
      },
    },
    openings: {
      type: Type.ARRAY,
      description: 'Doors, windows, arches, or curtain walls read from Floor Plans or Door/Window Schedules.',
      items: {
        type: Type.OBJECT,
        properties: {
          tag: {
            type: Type.STRING,
            description: "Opening tag (e.g., 'D1', 'D2', 'W1', 'W2', 'A1').",
          },
          kind: {
            type: Type.STRING,
            description: "One of 'door', 'window', 'arch', or 'curtain_wall'.",
          },
          label: {
            type: Type.STRING,
            description: "Descriptive label, e.g., 'Main Entrance Double Door' or 'Sliding Window'.",
          },
          rawReadText: {
            type: Type.STRING,
            description: "Raw size or schedule text read, e.g., '1200x2100mm'.",
          },
          widthM: {
            type: Type.NUMBER,
            description: 'Opening width in meters.',
          },
          heightM: {
            type: Type.NUMBER,
            description: 'Opening height in meters.',
          },
          sillHeightM: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Window sill height in meters if shown on schedule, else null.',
          },
          frameMaterial: {
            type: Type.STRING,
            description: 'Frame/finish material if shown (e.g. Steel, Aluminium, Hardwood), else empty string.',
          },
          count: {
            type: Type.INTEGER,
            description: 'Count on this sheet (for floor plans, visible occurrences; for schedules, scheduled qty or 1 if unstated).',
          },
          isUnclearOrEstimated: {
            type: Type.BOOLEAN,
            description: 'True if size or count was estimated rather than explicitly printed.',
          },
          note: {
            type: Type.STRING,
            description: 'Short note on locations or schedule remarks.',
          },
        },
        required: [
          'tag',
          'kind',
          'label',
          'rawReadText',
          'widthM',
          'heightM',
          'sillHeightM',
          'frameMaterial',
          'count',
          'isUnclearOrEstimated',
          'note',
        ],
      },
    },
    heights: {
      type: Type.OBJECT,
      description: 'Vertical dimensions read from Sections, Elevations, or Structural Details.',
      properties: {
        floorToFloorHeightM: {
          type: Type.NUMBER,
          nullable: true,
          description: 'Floor-to-floor vertical height in meters, else null.',
        },
        clearWallHeightM: {
          type: Type.NUMBER,
          nullable: true,
          description: 'Clear floor-to-soffit/ceiling wall height in meters, else null.',
        },
        slabThicknessM: {
          type: Type.NUMBER,
          nullable: true,
          description: 'Floor/suspended slab thickness in meters (e.g., 0.15), else null.',
        },
        foundationDepthM: {
          type: Type.NUMBER,
          nullable: true,
          description: 'Foundation trench/footing depth below ground level in meters, else null.',
        },
        substructureWallHeightM: {
          type: Type.NUMBER,
          nullable: true,
          description: 'Substructure / DPC plinth blockwork height in meters, else null.',
        },
        roofPitchDeg: {
          type: Type.NUMBER,
          nullable: true,
          description: 'Roof pitch angle in degrees (e.g., 25 or 30), else null.',
        },
        roofRiseM: {
          type: Type.NUMBER,
          nullable: true,
          description: 'Vertical roof king-post / ridge rise above eaves in meters, else null.',
        },
        parapetOrGableHeightM: {
          type: Type.NUMBER,
          nullable: true,
          description: 'Parapet or gable wall height above roof beam in meters, else null.',
        },
        notes: {
          type: Type.STRING,
          description: 'Concise summary of vertical level markers (NG, DPC, FFL, U/S Roof Beam).',
        },
      },
      required: [
        'floorToFloorHeightM',
        'clearWallHeightM',
        'slabThicknessM',
        'foundationDepthM',
        'substructureWallHeightM',
        'roofPitchDeg',
        'roofRiseM',
        'parapetOrGableHeightM',
        'notes',
      ],
    },
    roofWings: {
      type: Type.ARRAY,
      description: 'Roof wings and footprint details extracted from Roof Plans.',
      items: {
        type: Type.OBJECT,
        properties: {
          label: {
            type: Type.STRING,
            description: "Wing label e.g. 'Main Roof', 'Front Porch', 'Rear Wing'.",
          },
          roofShape: {
            type: Type.STRING,
            description: "One of 'gable', 'hip', 'dutch_gable', 'mono', or 'flat_parapet'.",
          },
          spanM: {
            type: Type.NUMBER,
            description: 'Shorter roof span width in meters.',
          },
          lengthM: {
            type: Type.NUMBER,
            description: 'Longer roof ridge/building length in meters.',
          },
          overhangM: {
            type: Type.NUMBER,
            description: 'Eaves overhang in meters (e.g. 0.6).',
          },
          pitchDegrees: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Slope angle in degrees if indicated on roof plan, else null.',
          },
          sheetTypeGuess: {
            type: Type.STRING,
            description: "One of 'longspan_alu', 'stone_coated', or 'corrugated'.",
          },
          isUnclearOrEstimated: {
            type: Type.BOOLEAN,
            description: 'True if visually estimated.',
          },
          note: {
            type: Type.STRING,
            description: 'Gutter/valley/ridge callouts.',
          },
        },
        required: [
          'label',
          'roofShape',
          'spanM',
          'lengthM',
          'overhangM',
          'pitchDegrees',
          'sheetTypeGuess',
          'isUnclearOrEstimated',
          'note',
        ],
      },
    },
    structuralMembers: {
      type: Type.ARRAY,
      description:
        'Structural footings, columns, beams, slabs, and rebar schedules extracted from Structural / Foundation Details or Rebar Schedules.',
      items: {
        type: Type.OBJECT,
        properties: {
          memberType: {
            type: Type.STRING,
            description:
              "One of 'strip_footing', 'pad_footing', 'raft', 'column', 'beam', 'slab', or 'lintel'.",
          },
          tag: {
            type: Type.STRING,
            description: "Member tag, e.g., 'P1', 'C1', 'GB1', 'B1', 'S1'.",
          },
          label: {
            type: Type.STRING,
            description: "Clear structural description, e.g., 'Pad Base F1 (1200x1200x350)'.",
          },
          scopeTag: {
            type: Type.STRING,
            description: "Level or scope e.g. 'Substructure', 'Ground Floor', '1st Floor', 'Roof'.",
          },
          count: {
            type: Type.INTEGER,
            description: 'Number of members if shown on plan/schedule, else 1.',
          },
          lengthM: {
            type: Type.NUMBER,
            description: 'Length in meters (for footings/beams) or cross-section X in meters (for columns).',
          },
          widthM: {
            type: Type.NUMBER,
            description: 'Width in meters.',
          },
          depthOrThicknessM: {
            type: Type.NUMBER,
            description: 'Depth, thickness, or height in meters.',
          },
          rebarSummary: {
            type: Type.STRING,
            description: "Compact rebar callout, e.g., '4Y16 + Y8@200' or 'Y12@150 B/W'.",
          },
          mainBarSize: {
            type: Type.STRING,
            description: "Dominant main bar size: 'Y12', 'Y16', or 'Y20'.",
          },
          barsCount: {
            type: Type.INTEGER,
            description: 'Main bar count per section (or 4 if mesh/slab).',
          },
          stirrupBarSize: {
            type: Type.STRING,
            description: "Link/stirrup bar size: 'Y8' or 'Y10'.",
          },
          stirrupSpacingMm: {
            type: Type.INTEGER,
            description: 'Link/mesh spacing in millimeters (e.g., 150 or 200).',
          },
          concreteMixLabel: {
            type: Type.STRING,
            description: "Concrete mix or grade if stated, e.g., '1:2:4' or 'C25'.",
          },
          isUnclearOrEstimated: {
            type: Type.BOOLEAN,
            description: 'True if inferred or partially legible.',
          },
          note: {
            type: Type.STRING,
            description: 'Additional cover/starter bar/foundation depth remarks.',
          },
        },
        required: [
          'memberType',
          'tag',
          'label',
          'scopeTag',
          'count',
          'lengthM',
          'widthM',
          'depthOrThicknessM',
          'rebarSummary',
          'mainBarSize',
          'barsCount',
          'stirrupBarSize',
          'stirrupSpacingMm',
          'concreteMixLabel',
          'isUnclearOrEstimated',
          'note',
        ],
      },
    },
    finishesSpecs: {
      type: Type.ARRAY,
      description: 'Finish specifications and room areas read from Finishes Schedules or Plans.',
      items: {
        type: Type.OBJECT,
        properties: {
          finishTarget: {
            type: Type.STRING,
            description: "One of 'floor_tile', 'wall_tile', 'ceiling', 'plaster', or 'paint'.",
          },
          areaScopeTag: {
            type: Type.STRING,
            description: "Room or floor scope e.g. 'Ground Floor', 'Wet Areas', 'Whole Building'.",
          },
          label: {
            type: Type.STRING,
            description: "Short descriptive label e.g. 'Living & Dining Porcelain Floor'.",
          },
          specSummary: {
            type: Type.STRING,
            description: "Spec callout e.g. '600x600 Matt Porcelain' or 'Cast POP Ceiling'.",
          },
          areaM2: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Area in m² if stated on schedule, else null.',
          },
          isUnclearOrEstimated: {
            type: Type.BOOLEAN,
            description: 'True if estimated.',
          },
          note: {
            type: Type.STRING,
            description: 'Room list or remarks.',
          },
        },
        required: [
          'finishTarget',
          'areaScopeTag',
          'label',
          'specSummary',
          'areaM2',
          'isUnclearOrEstimated',
          'note',
        ],
      },
    },
  },
  required: [
    'detectedUnit',
    'unitConfidence',
    'unitConfidenceReason',
    'overallLengthM',
    'overallWidthM',
    'footprintAreaM2',
    'footprintNote',
    'warnings',
    'walls',
    'openings',
    'heights',
    'roofWings',
    'structuralMembers',
    'finishesSpecs',
  ],
};

function categoryGuidance(cat: DesignSheetCategory): string {
  switch (cat) {
    case 'floor_plan':
      return 'Focus on extracting wall runs (separating external perimeter from internal/partition walls without double counting shared walls), overall footprint length/width/area, and every door/window/arch tag + count. Leave roofWings and structuralMembers empty unless explicitly detailed on this sheet.';
    case 'section':
      return 'Focus on vertical levels and dimensions in `heights`: floor-to-floor height, clear wall height (FFL to soffit), slab thickness, foundation excavation depth, substructure plinth height above foundation footing, roof pitch angle (degrees), and roof rise. Add any dimensioned strip/pad foundation cross-sections to `structuralMembers`.';
    case 'elevation':
      return 'Focus on `heights`: floor-to-floor heights, clear wall height, roof pitch angle, ridge rise, parapet height, and exterior wall/roof finish callouts in `finishesSpecs`.';
    case 'roof_plan':
      return 'Focus on `roofWings` (Main Roof, Porch, Veranda, Extensions) with roofShape (gable, hip, dutch_gable, mono, flat_parapet), spanM, lengthM, eaves overhangM, pitchDegrees (if printed), sheetTypeGuess, plus overall footprint length/width.';
    case 'structural_detail':
      return 'Focus on `structuralMembers` (pad footings, strip footings, raft slabs, columns C1/C2, ground/floor/roof beams, suspended slab thickness & reinforcement grids, lintels) including exact sizes in meters, counts if noted, main rebar size/count, stirrup size/spacing, and concrete mix grade. Also populate `heights` if foundation depth or slab thickness is shown.';
    case 'schedule':
      return 'Focus on tabular schedules: extract Door & Window schedules (tag D1/D2/W1/W2, exact width, height, sill height, frame material, and count if listed) into `openings`; extract Room Finish schedules into `finishesSpecs`; extract any Rebar / Column / Beam bending schedules into `structuralMembers`.';
  }
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '15mb' }));

  app.post('/api/plan-reader/extract', async (req, res) => {
    try {
      const body = (req.body || {}) as ExtractRequestBody;
      if (typeof body.imageDataUrl !== 'string') {
        res.status(400).json({ error: 'Missing design sheet image payload.' });
        return;
      }

      const parsedImage = parseDataUrl(body.imageDataUrl);
      if (!parsedImage) {
        res.status(400).json({
          error:
            'Invalid or oversized image. Please upload a PNG, JPEG, or WebP sheet under 10 MB.',
        });
        return;
      }

      const sheetCategory = normalizeCategory(body.sheetCategory);
      const rawScope =
        typeof body.scopeTag === 'string' && body.scopeTag.trim()
          ? body.scopeTag.trim()
          : typeof body.levelLabel === 'string' && body.levelLabel.trim()
          ? body.levelLabel.trim()
          : 'Ground Floor';
      const scopeTag = rawScope.slice(0, 80);

      const defaultWallHeightM =
        typeof body.defaultWallHeightM === 'number' &&
        Number.isFinite(body.defaultWallHeightM) &&
        body.defaultWallHeightM > 0.5 &&
        body.defaultWallHeightM <= 12
          ? body.defaultWallHeightM
          : 3.0;
      const unitPref = body.unitPreference === 'ft' ? 'feet' : 'meters';
      const unitOverride =
        typeof body.unitOverride === 'string' &&
        ['mm', 'cm', 'm', 'ft_in'].includes(body.unitOverride)
          ? body.unitOverride
          : 'auto';

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Plan Reader vision service is unavailable because the server API key is not configured. You can still enter and reconcile takeoff items manually.',
        });
        return;
      }

      const systemInstruction = [
        'You are an expert Quantity Surveyor and architectural/structural drawing reader.',
        'Analyze the uploaded construction design sheet and extract structured engineering takeoff data.',
        'All numeric length/width/height/depth/thickness outputs MUST be normalized to METERS (m) and areas to SQUARE METERS (m²), while preserving the original raw reading text in rawReadText.',
        `Sheet Category: "${sheetCategory}". ${categoryGuidance(sheetCategory)}`,
        'Unit Detection Rules:',
        '- Inspect dimension strings closely (e.g., 3600 / 900x2100 = mm; 360 / 90x210 = cm; 3.60 / 0.90x2.10 = m; 12\'-0" / 3\'-0"x7\'-0" = ft_in).',
        '- Report detectedUnit, unitConfidence (high/medium/low), and unitConfidenceReason concisely.',
        unitOverride !== 'auto'
          ? `- IMPORTANT USER OVERRIDE: The user specified this sheet is drawn in "${unitOverride}". Convert all printed numbers assuming "${unitOverride}" units into meters.`
          : '',
        'Quality Rules:',
        '- Whenever a dimension is blurry, cut off, unlabelled, or visually estimated, set isUnclearOrEstimated=true and add a concise warning in `warnings`.',
        '- Do not hallucinate items absent from this specific sheet category.',
      ]
        .filter(Boolean)
        .join('\n');

      const userPrompt = `Inspect this architectural/structural sheet tagged as Category="${sheetCategory}" and Scope="${scopeTag}". Default wall height fallback is ${defaultWallHeightM.toFixed(2)}m (user UI displays ${unitPref}, return all numeric values in meters and square meters).`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: parsedImage.mimeType,
                data: parsedImage.base64Data,
              },
            },
            { text: userPrompt },
          ],
        },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: PLAN_EXTRACTION_SCHEMA,
        },
      });

      const rawText = (response.text || '').trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Vision model returned an empty response. Try uploading a clearer sheet image.',
        });
        return;
      }

      const parsedJson = JSON.parse(rawText) as Record<string, unknown>;
      res.json(parsedJson);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unexpected error while analyzing the design sheet.';
      const status =
        /429|RESOURCE_EXHAUSTED/i.test(message)
          ? 429
          : /403|PERMISSION_DENIED|API_KEY_INVALID/i.test(message)
          ? 502
          : 500;
      console.error('[plan-reader/extract] error:', message);
      res.status(status).json({
        error:
          status === 429
            ? 'Plan Reader rate limit reached. Please wait a moment and try again, or edit the takeoff manually.'
            : 'Could not extract dimensions from this sheet automatically. Check image clarity or edit the schedule manually.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ...(process.env.DISABLE_HMR === 'true'
          ? { hmr: false, ws: false }
          : { ws: { server: httpServer } }),
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`BuildQuant Pro server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BuildQuant Pro server:', err);
  process.exit(1);
});

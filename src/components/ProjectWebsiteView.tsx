import React from 'react';
import { ArrowRight, Code2, ShieldCheck } from 'lucide-react';

interface ProjectWebsiteViewProps {
  onLaunchScreeningApp: () => void;
  onInspectTechStack: (techId?: string) => void;
}

const CONFIDENCE_VS_RELIABILITY = [
  {
    signal: 'Prediction',
    meaning: 'What class the model selected (No apparent signs vs Possible DR signs).',
  },
  {
    signal: 'Raw model score',
    meaning:
      'How strongly the model output favors that class (e.g. 87%); never a guarantee of medical correctness.',
  },
  {
    signal: 'Image quality',
    meaning: 'Whether retinal sharpness, illumination, contrast, and field coverage are usable.',
  },
  {
    signal: 'Prediction stability',
    meaning:
      'Whether small controlled changes (brightness, contrast, crop) cause large prediction shifts.',
  },
  {
    signal: 'Explanation consistency',
    meaning: 'Whether the Grad-CAM heatmap attribution remains spatially consistent under perturbations.',
  },
  {
    signal: 'Reliability status',
    meaning:
      'Conservative application-level decision: Acceptable for screening display OR UNCERTAIN / HUMAN REVIEW.',
  },
];

const PIPELINE_STAGES = [
  {
    step: '01',
    title: 'JavaFX / Web Input',
    desc: 'Accepts retinal fundus photograph from public research dataset or clinic camera.',
    techId: 'javafx-ui',
  },
  {
    step: '02',
    title: 'OpenCV Quality Gate',
    desc: 'Measures Laplacian blur variance, exposure, contrast spread, and circular coverage.',
    techId: 'opencv-java',
  },
  {
    step: '03',
    title: 'ONNX / DJL Inference',
    desc: 'Runs exported CNN weights inside Java JVM to compute screening class + raw score.',
    techId: 'onnx-runtime',
  },
  {
    step: '04',
    title: 'Self-Challenge Stability',
    desc: 'Applies brightness, contrast, and crop perturbations to detect brittle predictions.',
    techId: 'opencv-java',
  },
  {
    step: '05',
    title: 'Grad-CAM XAI',
    desc: 'Produces visual attention heatmap and checks spatial IoU attribution consistency.',
    techId: 'grad-cam',
  },
  {
    step: '06',
    title: 'Reliability Monitor',
    desc: 'Enforces conservative UNCERTAIN / HUMAN REVIEW state whenever checks fail.',
    techId: 'reliability-monitor',
  },
  {
    step: '07',
    title: 'Multilingual + TTS',
    desc: 'Translates outcome into English, Hindi, and regional languages with voice output.',
    techId: 'multilingual-tts',
  },
];

const SAFETY_RULES = [
  'Never state that the AI has diagnosed a patient.',
  'Never interpret raw model confidence (e.g., 87%) as medical certainty.',
  'Always allow an UNCERTAIN outcome when reliability checks fail.',
  'Flag poor-quality, blurry, or dark retinal images instead of forcing a prediction.',
  'Use human and ophthalmologist review as the mandatory escalation path.',
  'Clearly label Dr.Screening as an educational and research prototype.',
  'Use public research datasets and avoid uploading real patient PII without privacy safeguards.',
];

export const ProjectWebsiteView: React.FC<ProjectWebsiteViewProps> = ({
  onLaunchScreeningApp,
  onInspectTechStack,
}) => {
  return (
    <div className="space-y-12 pb-12">
      {/* Hero Section */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <p className="text-xs font-medium text-teal-800">
                Second-Year Java + AI Research Project · Rural India Healthcare Prototype
              </p>
              <h1
                className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Uncertainty-Aware, Explainable and Multilingual AI for Diabetic Retinopathy Screening
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
                Dr.Screening is a Java-architected screening prototype that evaluates retinal fundus images, verifies prediction reliability through self-challenge perturbations, visualizes model attention with Grad-CAM, and communicates results in English, Hindi, and regional Indian languages with voice output.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onLaunchScreeningApp}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors whitespace-nowrap"
              >
                <span>Open Screening App</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onInspectTechStack('onnx-runtime')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <Code2 className="w-4 h-4" />
                <span>Inspect Java Tech Stack</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-950 p-6 sm:p-8 flex flex-col justify-between text-slate-100 border-t lg:border-t-0 lg:border-l border-slate-200">
            <div className="aspect-square max-w-[260px] mx-auto w-full rounded-full overflow-hidden border border-slate-800">
              <img
                src="/src/assets/images/fundus_dr_signs_1796227534972.jpg"
                alt="Retinal fundus sample from research dataset"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="mt-6 pt-4 border-t border-slate-800 space-y-1">
              <p className="text-xs font-mono text-teal-400">CORE DESIGN RULE</p>
              <p className="text-sm font-semibold text-white">
                AI Is Not a Doctor — The system must be allowed to say UNCERTAIN.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Why Diabetic Retinopathy & Core Principle */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
          <h2 className="text-lg font-bold text-slate-900">
            01. Why Diabetic Retinopathy?
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Diabetic retinopathy is an eye condition associated with diabetes in which long-term elevated blood sugar damages small blood vessels in the retina. Retinal photographs contain visual patterns—such as micro-dots, exudates, and vascular changes—making fundus analysis a meaningful educational benchmark for computer vision in low-resource clinics.
          </p>
        </article>

        <article className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
          <h2 className="text-lg font-bold text-slate-900">
            02. Model Confidence vs Reliability
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            A raw model score such as 87% does not mean &ldquo;87% chance the patient has the disease.&rdquo; Neural networks can be poorly calibrated and highly confident on blurry or out-of-distribution inputs. Dr.Screening separates raw output scores from application-level reliability gates.
          </p>
        </article>
      </section>

      {/* Confidence vs Reliability Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">
            03. Six Reliability Signals Evaluated Before Display
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6 w-56">Signal</th>
                <th className="py-3 px-6">What It Means in Dr.Screening</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {CONFIDENCE_VS_RELIABILITY.map((row) => (
                <tr key={row.signal} className="hover:bg-slate-50/70">
                  <td className="py-3 px-6 font-semibold text-slate-900 whitespace-nowrap">
                    {row.signal}
                  </td>
                  <td className="py-3 px-6 text-slate-600">{row.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Java + AI 7-Stage Pipeline */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              04. Java + AI End-to-End Architecture
            </h2>
            <p className="text-sm text-slate-600">
              Click any pipeline stage below to inspect its corresponding Java class implementation.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PIPELINE_STAGES.map((stage) => (
            <button
              key={stage.step}
              type="button"
              onClick={() => onInspectTechStack(stage.techId)}
              className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-teal-600 hover:bg-teal-50/30 transition-colors space-y-1.5"
            >
              <span className="text-xs font-mono font-semibold text-teal-700">
                Stage {stage.step}
              </span>
              <h3 className="text-sm font-bold text-slate-900">{stage.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{stage.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Safety Rules */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0" />
          <h2 className="text-base font-bold text-slate-900">
            05. Mandatory Safety Rules for the Prototype
          </h2>
        </div>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-sm text-slate-700">
          {SAFETY_RULES.map((rule) => (
            <li key={rule} className="flex items-start gap-2">
              <span className="font-mono text-teal-700 font-bold">·</span>
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};

import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { ClassList } from "@/components/ClassList";
import { ClassScoreChart } from "@/components/ClassScoreChart";
import { ConfusionMatrix } from "@/components/ConfusionMatrix";
import { formatLabel, percent } from "@/lib/labels";
import { LOW_CONFIDENCE, metrics } from "@/lib/metrics";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "About the model",
  description: "How PhytoScan works, the data it learned from, measured results and known limits.",
};

// The 33 unlabelled test photos are named after their disease, e.g. "TomatoEarlyBlight3.JPG"
const TEST_PHOTO_LABELS: Record<string, string> = {
  AppleCedarRust: "Apple___Cedar_apple_rust",
  AppleScab: "Apple___Apple_scab",
  CornCommonRust: "Corn_(maize)___Common_rust_",
  PotatoEarlyBlight: "Potato___Early_blight",
  PotatoHealthy: "Potato___healthy",
  TomatoEarlyBlight: "Tomato___Early_blight",
  TomatoHealthy: "Tomato___healthy",
  TomatoYellowCurlVirus: "Tomato___Tomato_Yellow_Leaf_Curl_Virus",
};

const pct1 = (x: number) => `${(x * 100).toFixed(1)}%`;
const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

const flow = [
  { title: "Your photo", body: "Sent from the browser to the PhytoScan server." },
  { title: "FastAPI server", body: "Checks the file is a JPG or PNG under 10 MB." },
  { title: "MobileNetV2 model", body: "Resizes the leaf to 224 × 224 pixels and scores all 38 classes." },
  { title: "Result", body: "The three highest scores come back, and the check is saved to your history." },
];

export default function AboutPage() {
  const tests = metrics.test_photos.map((t) => {
    const key = t.file.replace(/\d*\.\w+$/, "");
    return { ...t, expected: TEST_PHOTO_LABELS[key] };
  });
  const testCorrect = tests.filter((t) => t.label === t.expected).length;
  const misses = tests.filter((t) => t.expected && t.label !== t.expected);
  const weakest = [...metrics.per_class].sort((a, b) => a.f1 - b.f1).slice(0, 3);
  const thresholdRow = metrics.threshold_table.find((r) => r.threshold === LOW_CONFIDENCE);

  return (
    <article>
      <header className="border-b border-line bg-surface">
        <div className="container-page py-16 md:py-24">
          <h1 className="page-title max-w-[16ch]">How PhytoScan works</h1>
          <p className="measure mt-6 text-lg text-stone md:text-xl">
            The model behind the results, the data it learned from, how well it does, and where it falls short.
          </p>
        </div>
      </header>

      <div className="container-page">
        <section aria-labelledby="what-title" className="section border-b border-line">
          <h2 id="what-title" className="section-title">What the project does</h2>
          <p className="measure mt-6">
            PhytoScan looks at a photo of a single leaf and suggests which of 38 classes it most likely belongs
            to: a specific disease on one of 14 crops, or a healthy leaf. It shows the top three matches with a
            confidence score for each, and a chat assistant answers follow-up questions about symptoms, spread
            and care.
          </p>
        </section>

        <section aria-labelledby="flow-title" className="section border-b border-line">
          <h2 id="flow-title" className="section-title">From photo to result</h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-4 md:gap-4">
            {flow.map((step, i) => (
              <li key={step.title} className="relative rounded-xl border border-line bg-surface p-5">
                <p className="font-heading text-3xl font-semibold text-leaf" aria-hidden="true">{i + 1}</p>
                <h3 className="subheading mt-2">{step.title}</h3>
                <p className="small-text mt-2 text-stone">{step.body}</p>
                {i < flow.length - 1 && (
                  <ArrowRight className="absolute top-1/2 -right-4 hidden size-4 -translate-y-1/2 text-edge md:block" aria-hidden="true" />
                )}
              </li>
            ))}
          </ol>
          <p className="measure mt-8 text-stone">
            The model is MobileNetV2, a small image classifier that runs quickly on an ordinary processor. It
            started from an existing plant disease model and was fine-tuned on the dataset below using a GPU in
            Google Colab. Chat replies come from a language model hosted by Groq.
          </p>
        </section>

        <section aria-labelledby="data-title" className="section border-b border-line">
          <h2 id="data-title" className="section-title">Dataset</h2>
          <dl className="mt-8 grid gap-x-8 gap-y-6 md:grid-cols-[200px_1fr]">
            <dt className="font-semibold">Name</dt>
            <dd>New Plant Diseases Dataset (Augmented)</dd>
            <dt className="font-semibold">Source</dt>
            <dd>
              <a className="text-link" href="https://www.kaggle.com/datasets/vipoooool/new-plant-diseases-dataset">
                Kaggle, published by Samir Bhattarai
              </a>
              . It is an augmented copy of the{" "}
              <a className="text-link" href="https://github.com/spMohanty/PlantVillage-Dataset">PlantVillage dataset</a>.
            </dd>
            <dt className="font-semibold">Licence</dt>
            <dd>Listed on Kaggle as &ldquo;Data files © Original Authors&rdquo;.</dd>
            <dt className="font-semibold">Size</dt>
            <dd>70,295 training and 17,572 validation images in 38 classes, plus 33 separate test photos.</dd>
          </dl>
        </section>

        <section aria-labelledby="results-title" className="section border-b border-line">
          <h2 id="results-title" className="section-title">Measured results</h2>
          <p className="measure mt-6 text-stone">
            These scores show how well the model recognises leaf diseases across{" "}
            {metrics.images.toLocaleString("en-GB")} validation images. Last measured on{" "}
            {dateFormat.format(new Date(metrics.measured_on))}.
          </p>

          <dl className="mt-10 grid gap-6 sm:grid-cols-3">
            <div className="border-t-2 border-leaf pt-4">
              <dt className="text-stone">Accuracy</dt>
              <dd className="mt-1 font-heading text-4xl font-semibold">{pct1(metrics.accuracy)}</dd>
            </div>
            <div className="border-t-2 border-leaf pt-4">
              <dt className="text-stone">Average F1 across classes</dt>
              <dd className="mt-1 font-heading text-4xl font-semibold">{metrics.macro_f1.toFixed(3)}</dd>
            </div>
            <div className="border-t-2 border-leaf pt-4">
              <dt className="text-stone">Separate test photos correct</dt>
              <dd className="mt-1 font-heading text-4xl font-semibold">{testCorrect} of {tests.length}</dd>
            </div>
          </dl>

          <div className="measure mt-10 space-y-4">
            <p>
              <strong className="font-semibold">Read these numbers with care.</strong> The validation images were made
              by flipping, rotating and recolouring the same original photos as the training images, so they are
              very similar to what the model has already seen. Real photos taken in a field will score lower.
            </p>
            {misses.length > 0 && (
              <p>
                Of the {tests.length} separate test photos, the model got {misses.length === 1 ? "one" : misses.length} wrong:{" "}
                {misses.map((m, i) => (
                  <span key={m.file}>
                    {i > 0 && "; "}
                    {formatLabel(m.expected).text} was read as {formatLabel(m.label).text} ({percent(m.confidence)})
                  </span>
                ))}
                .
              </p>
            )}
            <p>
              The weakest classes are{" "}
              {weakest.map((c, i) => (
                <span key={c.label}>
                  {i > 0 && (i === weakest.length - 1 ? " and " : ", ")}
                  {formatLabel(c.label).text} (F1 {c.f1.toFixed(3)})
                </span>
              ))}
              . Diseases with similar spots on the same crop are confused most often.
            </p>
          </div>

          <h3 className="subheading mt-14">When the site says it isn&apos;t sure</h3>
          <p className="measure mt-4">
            If the top match scores below {percent(LOW_CONFIDENCE)}, the result says &ldquo;Not sure about this
            one&rdquo;. This cut-off was chosen from the validation results: it is the highest score at which
            predictions below it were wrong at least one time in four.
            {thresholdRow && (
              <>
                {" "}On the validation set, {pct1(1 - thresholdRow.share_above)} of images fell below it, and they held{" "}
                {percent(thresholdRow.errors_below)} of all mistakes. Above it, {pct1(thresholdRow.accuracy_above)} of
                predictions were correct.
              </>
            )}
          </p>

          <h3 className="subheading mt-14">Results for each class</h3>
          <ClassScoreChart classes={metrics.per_class} />
          <div className="relative mt-6 overflow-x-auto rounded-xl border border-line bg-surface" tabIndex={0} role="region" aria-label="Results for each class">
            <table className="w-full text-left tabular-nums">
              <caption className="sr-only">Precision, recall and F1 score for each class on the validation images</caption>
              <thead>
                <tr className="border-b border-line text-stone">
                  <th scope="col" className="px-4 py-3 font-semibold">Class</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Precision</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Recall</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">F1</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Images</th>
                </tr>
              </thead>
              <tbody>
                {metrics.per_class.map((c) => (
                  <tr key={c.label} className="border-b border-line last:border-0">
                    <th scope="row" className="px-4 py-2.5 font-normal whitespace-nowrap">{formatLabel(c.label).text}</th>
                    <td className="px-4 py-2.5 text-right">{c.precision.toFixed(3)}</td>
                    <td className="px-4 py-2.5 text-right">{c.recall.toFixed(3)}</td>
                    <td className={`px-4 py-2.5 text-right font-semibold ${c.f1 < 0.97 ? "text-rust" : ""}`}>{c.f1.toFixed(3)}</td>
                    <td className="px-4 py-2.5 text-right text-stone">{c.support}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="subheading mt-14">Confusion matrix</h3>
          <p className="measure mt-4 text-stone">
            Each row is the true class and each column is what the model predicted. Green cells on the diagonal
            are correct; rust-coloured cells are mistakes. Scroll sideways to see every column.
          </p>
          <ConfusionMatrix classes={metrics.classes} matrix={metrics.confusion_matrix} />
        </section>

        <section aria-labelledby="limits-title" className="section border-b border-line">
          <h2 id="limits-title" className="section-title">Known limitations</h2>
          <ul className="measure mt-6 list-disc space-y-3 pl-5">
            <li>
              <strong className="font-semibold">Real field photos are harder.</strong> Almost every training image is a
              single leaf on a plain background in even light. Busy backgrounds, several leaves, shadows or blur
              make mistakes more likely.
            </li>
            <li>
              <strong className="font-semibold">Only 38 classes.</strong> A plant or disease outside the list below
              will still get the closest match from the list, which will be wrong.
            </li>
            <li>
              <strong className="font-semibold">One problem per leaf.</strong> The model picks a single class, so a
              leaf with two problems, or with nutrient or water stress, can be misread.
            </li>
            <li>
              <strong className="font-semibold">Not a diagnosis.</strong> Confirm the result with a local agriculture
              expert before treating a crop. Chat answers are general advice and can also be wrong.
            </li>
          </ul>
        </section>

        <section id="classes" aria-labelledby="classes-title" className="section scroll-mt-24 border-b border-line">
          <h2 id="classes-title" className="section-title">Supported classes</h2>
          <ClassList />
        </section>

        <section aria-labelledby="who-title" className="section">
          <h2 id="who-title" className="section-title">Who built it</h2>
          <p className="measure mt-6">
            PhytoScan is a final year project by{" "}
            <a className="text-link" href={SITE.authorUrl}>{SITE.author}</a>. The code, training notebook and
            evaluation script are on <a className="text-link" href={SITE.repoUrl}>GitHub</a>.
          </p>
          <p className="measure small-text mt-4 text-stone">
            Leaf photos on the home page from Unsplash, by{" "}
            <a className="underline underline-offset-4" href="https://unsplash.com/photos/close-up-of-a-vibrant-green-leafs-intricate-vein-structure-CCVAQcWX2jY">Bernd Dittrich</a>,{" "}
            <a className="underline underline-offset-4" href="https://unsplash.com/photos/macro-shot-of-green-leaf-dq7jErOBJbo">Vishwa Trivedi</a>,{" "}
            <a className="underline underline-offset-4" href="https://unsplash.com/photos/close-up-of-a-textured-leaf-with-a-prominent-central-vein-4NMQbdBo-oo">Emanuel Haas</a> and{" "}
            <a className="underline underline-offset-4" href="https://unsplash.com/photos/close-up-of-a-green-leafs-intricate-vein-pattern-tl32U8bsAy8">Soubhagya Satpathy</a>.
          </p>
          <Link href="/diagnose" className="btn-primary mt-8">Check a leaf</Link>
        </section>
      </div>
    </article>
  );
}

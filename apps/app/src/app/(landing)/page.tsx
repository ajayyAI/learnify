import CallToAction from './_components/call-to-action';
import DashboardSnippet from './_components/dashboard-snippet';

export default function Home() {
  return (
    <main className="flex flex-col gap-36 py-20 md:px-10">
      <div>
        <CallToAction />
        <DashboardSnippet />
      </div>
    </main>
  );
}

import SessionForm from '@/components/SessionForm';

export default function NewSessionPage() {
  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-white mb-6">Log Session</h1>
      <SessionForm mode="new" />
    </div>
  );
}

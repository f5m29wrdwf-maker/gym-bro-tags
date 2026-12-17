import { Sheet } from '../components/ui.jsx';
import { ExerciseBrowser } from './Library.jsx';

export default function PickerSheet({ data, onClose }) {
  if (!data) return <Sheet open={false} />;
  return (
    <Sheet open onClose={onClose} title="Add exercise" full>
      <ExerciseBrowser
        initialEquip={data.mode === 'bodyweight' ? 'bodyweight' : 'all'}
        onPick={(id) => {
          data.onPick(id);
          onClose();
        }}
      />
    </Sheet>
  );
}

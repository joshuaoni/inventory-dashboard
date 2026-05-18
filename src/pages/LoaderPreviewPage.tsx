import { Meta4Loader } from '../components/ui/Meta4Loader';

export function LoaderPreviewPage() {
  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'white',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
    }}>
      <Meta4Loader size={120} />
    </div>
  );
}

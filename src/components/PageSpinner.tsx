import { Meta4Loader } from './ui/Meta4Loader';

export const PageSpinner = () => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '60vh',
    }}
  >
    <Meta4Loader size={40} />
  </div>
);

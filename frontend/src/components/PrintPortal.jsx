import { createPortal } from 'react-dom';
// Nội dung chỉ hiện khi in (Ctrl+P / window.print())
export default function PrintPortal({ children }) { return createPortal(<div className="print-only">{children}</div>, document.body); }

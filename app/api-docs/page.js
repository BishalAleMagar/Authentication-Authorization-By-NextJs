import { getDocs } from '../../lib/swagger';
import SwaggerViewer from './react-swagger';

export default async function DocsPage() {
    const spec = await getDocs();
    return <SwaggerViewer spec={spec} />;
}

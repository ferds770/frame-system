import { GetServerSideProps } from 'next';
import { prisma } from '../../lib/prisma';

export const getServerSideProps: GetServerSideProps = async (context) => {
    const { frameId } = context.params || {};

    if (typeof frameId !== 'string') {
        return { notFound: true };
    }

    const frame = await prisma.frame.findUnique({
        where: { frameId },
        include: {
            evidence: true,
            witnesses: true,
            ownershipHistory: true,
        },
    });

    if (!frame) {
        return { notFound: true };
    }

    return { props: { frame } };
};

export default function ResolverPage({ frame }: any) {
    return (
        <div className="container mx-auto p-4">
            <h1 className="text-4xl font-bold mb-4">Resolver: {frame.title}</h1>
            <div className="space-y-4">
                <p><strong>Frame ID:</strong> {frame.frameId}</p>
                <p><strong>Declarant:</strong> {frame.declarant}</p>
                <p><strong>Declaration:</strong> {frame.declaration}</p>
                <p><strong>Intent:</strong> {frame.intent || 'N/A'}</p>
                <p><strong>Ownership Status:</strong> {frame.ownershipStatus}</p>
                <p><strong>Rights:</strong> {frame.rights || 'N/A'}</p>
                <p><strong>License Type:</strong> {frame.licenseType || 'N/A'}</p>
                <p><strong>Verification Status:</strong> {frame.status}</p>
                <p><strong>Hash Status:</strong> {frame.hash}</p>
                <p><strong>Timestamp:</strong> {new Date(frame.createdAt).toLocaleString()}</p>
                <p><strong>Evidence Count:</strong> {frame.evidence.length}</p>
                <p><strong>Witness Count:</strong> {frame.witnesses.length}</p>
                <p><strong>Ownership History:</strong> {frame.ownershipHistory.length} events</p>
            </div>
        </div>
    );
}
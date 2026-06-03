import { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '../../../lib/prisma';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    const { id } = req.query;

    if (typeof id !== 'string') {
        return res.status(400).json({ message: 'Invalid Frame ID' });
    }

    if (req.method === 'GET') {
        try {
            const frame = await prisma.frame.findUnique({
                where: { frameId: id },
            });
            if (!frame) return res.status(404).json({ message: 'Frame not found' });
            res.status(200).json(frame);
        } catch (error) {
            res.status(500).json({ message: 'Failed to fetch Frame', error });
        }
    } else if (req.method === 'PATCH') {
        try {
            const updatedFrame = await prisma.frame.update({
                where: { frameId: id },
                data: req.body,
            });
            res.status(200).json(updatedFrame);
        } catch (error) {
            res.status(500).json({ message: 'Failed to update Frame', error });
        }
    } else {
        res.setHeader('Allow', ['GET', 'PATCH']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
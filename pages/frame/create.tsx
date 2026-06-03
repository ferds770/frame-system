import { useState } from 'react';
import { useRouter } from 'next/router';

export default function CreateFramePage() {
    const router = useRouter();
    const [formData, setFormData] = useState({
        title: '',
        declarant: '',
        declaration: '',
        intent: '',
        category: '',
        ownershipStatus: '',
        rights: '',
        licenseType: '',
    });

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        const response = await fetch('/api/frames', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData),
        });
        if (response.ok) {
            const frame = await response.json();
            router.push(`/frame/${frame.frameId}`);
        }
    }

    function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    }

    return (
        <div className="container mx-auto p-4">
            <h1 className="text-4xl font-bold mb-4">Create New Frame</h1>
            <form onSubmit={handleSubmit} className="space-y-4">
                {['title', 'declarant', 'declaration', 'intent', 'category', 'ownershipStatus', 'rights', 'licenseType'].map((field) => (
                    <div key={field}>
                        <label className="block text-sm font-medium text-gray-700 capitalize" htmlFor={field}>{field}</label>
                        <input
                            id={field}
                            name={field}
                            type={field === 'declaration' ? 'textarea' : 'text'}
                            required
                            value={formData[field]}
                            onChange={handleChange}
                            className="w-full p-2 border border-gray-300 rounded"
                        />
                    </div>
                ))}
                <button type="submit" className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-400">
                    Submit Frame
                </button>
            </form>
        </div>
    );
}
import React from 'react';
import { Head, Link, router } from '@inertiajs/react';

interface WashPackage {
    id: number;
    name: string;
    price: string;
    description: string;
}

interface Props {
    washPackages: {
        data: WashPackage[];
        links: any[];
    };
    filters: {
        search: string;
    };
}

export default function Index({ washPackages, filters }: Props) {
    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        router.get(
            '/wash-packages',
            { search: e.target.value },
            { preserveState: true, replace: true }
        );
    };

    return (
        <div className="p-6">
            <Head title="Wash Packages" />

            {/* Header Container with Back Button */}
            <div className="flex items-center gap-4 mb-4">
                <Link
                    href="/dashboard"
                    className="px-3 py-1.5 text-sm bg-pink-200 hover:bg-pink-300 text-black-800 rounded transition duration-150 ease-in-out flex items-center gap-1 font-medium"
                >
                    ← Back
                </Link>
                <h1 className="text-2xl font-bold">Wash Packages</h1>
            </div>

            <input
                type="text"
                placeholder="Search package..."
                defaultValue={filters.search}
                onChange={handleSearch}
                className="border p-2 rounded mb-4 w-full max-w-xs"
            />

            <table className="w-full border-collapse border border-pink-300">
                <thead>
                    <tr className="bg-pink-100">
                        <th className="border p-2 text-left">ID</th>
                        <th className="border p-2 text-left">Package Name</th>
                        <th className="border p-2 text-left">Price</th>
                        <th className="border p-2 text-left">Description</th>
                    </tr>
                </thead>
                <tbody>
                    {washPackages.data.map((pkg) => (
                        <tr key={pkg.id}>
                            <td className="border p-2">{pkg.id}</td>
                            <td className="border p-2">{pkg.name}</td>
                            <td className="border p-2">${pkg.price}</td>
                            <td className="border p-2">{pkg.description ?? 'N/A'}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
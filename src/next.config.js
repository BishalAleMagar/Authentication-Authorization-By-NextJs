const nextConfig = {
    async redirects() {
        return [
            {
                source: '/',
                destination: '/api-docs',
                permanent: false,
            },
        ];
    },
};
export default nextConfig;
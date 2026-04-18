import { compile } from 'mdsvex';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

const mdsvexConfig = {
    remarkPlugins: [remarkMath],
    rehypePlugins: [[rehypeKatex, { output: 'html' }]]
};

const input = `
Some text
$$
\\rho = \\frac{1}{2}
$$
`;

compile(input, mdsvexConfig).then(result => {
    console.log("Compiled result:");
    console.log(result.code);
}).catch(err => {
    console.error("Compilation error:", err);
});

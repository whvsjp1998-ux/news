from openai import OpenAI
from typing import Optional
from ..core.config import get_settings


class StyleAnalyzer:
    def __init__(self):
        settings = get_settings()
        self.client = OpenAI(
            api_key=settings.deepseek_api_key,
            base_url=settings.deepseek_base_url,
        )
        self.model = settings.chat_model

    def analyze_articles(self, article_texts: list[str]) -> str:
        combined_text = "\n\n---\n\n".join(article_texts[:10])

        prompt = f"""请分析以下文章的风格特征，生成一份详细的风格模板。

需要提取以下维度的特征：
1. 语言风格（正式/轻松、专业术语使用频率、句式长短）
2. 文章结构（开头方式、段落组织、逻辑衔接、结尾技巧）
3. 内容特点（案例使用、数据引用、观点表达方式）
4. 读者定位（面向受众、阅读难度）

请以结构化的JSON格式输出，示例：
{{
    "language_style": {{
        "tone": "正式/轻松/中性",
        "technical_level": "高/中/低",
        "sentence_pattern": "长句为主/短句为主/长短结合",
        "characteristic_words": ["词1", "词2"]
    }},
    "structure": {{
        "opening_style": "开门见山/悬念引入/问题引导",
        "paragraph_style": "论点-论据/故事线/并列结构",
        "closing_style": "总结升华/金句收尾/行动号召"
    }},
    "content_features": {{
        "uses_cases": true,
        "uses_data": true,
        "viewpoint_expression": "直接陈述/委婉表达/对比论证"
    }},
    "audience": {{
        "target": "描述目标读者",
        "difficulty_level": "入门/进阶/专业"
    }}
}}

以下是文章内容：
{combined_text}
"""
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
        )
        return response.choices[0].message.content

    def generate_style_prompt(self, style_analysis: str, custom_requirements: Optional[str] = None) -> str:
        template_prompt = f"""你是资深科技内容编辑，擅长撰写公众号科技/AI资讯文章。

已根据参考文章提取的风格特征：
{style_analysis}
"""
        if custom_requirements:
            template_prompt += f"\n额外要求：\n{custom_requirements}\n"
        template_prompt += """
写作要求：
- 标题简洁有力，吸引点击
- 开头快速切入主题，引发兴趣
- 正文逻辑清晰，案例丰富
- 结尾有深度，引发思考或讨论
- 适度使用专业术语，但需解释
- 长度建议1500-2500字
"""
        return template_prompt

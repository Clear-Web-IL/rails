import { resolve } from "node:path";

const container = resolve(import.meta.dirname, "../../di/container.ts");

export default {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      controller:
        "Resolve a controller in app/api. The key {{key}} can select another layer. " +
        "Keep business logic in a use case behind the controller.",
    },
  },
  create(context) {
    const services = context.sourceCode.parserServices;
    const checker = services.program.getTypeChecker();
    return {
      CallExpression(node) {
        const call = services.esTreeNodeToTSNodeMap.get(node);
        // Resolve the declaration so aliases work and local names do not collide.
        const fn = checker.getResolvedSignature(call)?.declaration;
        if (
          fn?.name?.getText() !== "getInjection" ||
          resolve(fn.getSourceFile().fileName) !== container
        ) {
          return;
        }

        const key = call.arguments[0];
        const type = key && checker.getTypeAtLocation(key);
        const choices = type?.isUnion() ? type.types : [type];
        if (!choices.every((t) => t?.isStringLiteral() && t.value.endsWith("Controller"))) {
          context.report({
            node: node.arguments[0] ?? node,
            messageId: "controller",
            data: { key: type ? checker.typeToString(type) : "(missing)" },
          });
        }
      },
    };
  },
};

/** @jsxImportSource @cutout/kernel */

import { assertSnapshot } from "@std/testing/snapshot";
import type { XOJSX } from "./module.ts";

const TEST_GROUP = "jsx";

Deno.test(`${TEST_GROUP}`, assertXOJSXSnapshot(<div></div>));

Deno.test(
  `${TEST_GROUP} - attributes`,
  assertXOJSXSnapshot(
    <div style={{ color: "red" }} id="my-cool-div"></div>,
  ),
);

Deno.test(
  `${TEST_GROUP} - children`,
  assertXOJSXSnapshot(
    <ul>
      <li>Child #1</li>
      <li>Child #2</li>
      <li>Child #3</li>
    </ul>,
  ),
);

Deno.test(
  `${TEST_GROUP} - mapped children`,
  assertXOJSXSnapshot(
    <ul>
      {["Child #1", "Child #2", "Child #3"].map((message, index) => (
        <li key={index}>{message}</li>
      ))}
    </ul>,
  ),
);

Deno.test(
  `${TEST_GROUP} - children + attributes`,
  assertXOJSXSnapshot(
    <ul id="main">
      <li class="selected">Child #1</li>
      <li>Child #2</li>
      <li disabled>Child #3</li>
    </ul>,
  ),
);

Deno.test(
  `${TEST_GROUP} - nested children`,
  assertXOJSXSnapshot(
    <div>
      <div>
        <div>
          <div>
            <div>
              Hello, World!
            </div>
          </div>
        </div>
      </div>
    </div>,
  ),
);

Deno.test(
  `${TEST_GROUP} - nested children + attributes`,
  assertXOJSXSnapshot(
    <div id="1">
      <div id="2">
        <div id="3" onClick={() => console.log("Hello from id #3!")}>
          <div id="4">
            <div id="5">
              Hello, World!
            </div>
          </div>
        </div>
      </div>
    </div>,
  ),
);

Deno.test(
  `${TEST_GROUP} - fragment`,
  assertXOJSXSnapshot(
    <>
      <span>Hello #1</span>
      <span>Hello #2</span>
    </>,
  ),
);

Deno.test(
  `${TEST_GROUP} - custom element`,
  (test) => {
    const MyElement = ({ hello }: { hello: string }) => <div>{hello}</div>;

    assertXOJSXSnapshot(
      <MyElement hello="Hello, Daniel!" />,
    )(test);
  },
);

function assertXOJSXSnapshot([, render]: XOJSX) {
  return async (test: Deno.TestContext) =>
    await assertSnapshot(test, [...render()]);
}

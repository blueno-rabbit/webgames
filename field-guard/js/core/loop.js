// 固定タイムステップのゲームループ。
// update は常に同じ間隔（CONFIG.timestep）で呼ばれるので、端末の速さでゲームの速さが変わらない。

export function startLoop({ step, update, draw }) {
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25; // タブ復帰時などの大きな飛びを抑える
    acc += dt;
    let n = 0;
    while (acc >= step && n < 10) {
      update(step);
      acc -= step;
      n++;
    }
    if (n >= 10) acc = 0;
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

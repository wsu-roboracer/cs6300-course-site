.. _doc_weber_lab1:

.. rst-class:: lab-page lab1-page

Lab 1 - Introduction to ROS2
=============================

.. todo:: Customize this lab for Weber.

.. admonition:: New to ROS 2? Start with the walkthrough
   :class: tip

   `Lab 1 step by step <https://wsu-roboracer.github.io/cs6300-lab1-walkthrough/>`_ walks
   through what you are building and why, in six steps: the package, the two nodes, the
   launch file, the command line, and what the check script scores. About three minutes.

| **Repository:** `Github Repository <https://github.com/f1tenth/f1tenth_lab1_template/tree/24f7320ebf1b9a325a2039d4208204da4454d1ab>`_


.. raw:: html

    <link rel="stylesheet" href="../../_static/css/lab-readme.css">
    <script defer src="https://cdn.jsdelivr.net/npm/marked@15.0.12/marked.min.js"></script>
    <script defer src="https://cdn.jsdelivr.net/npm/dompurify@3.2.7/dist/purify.min.js"></script>
    <script defer src="../../_static/js/lab-readme.js"></script>

    <div class="lab-github-readme"
         data-lab-id="lab1"
         data-section-numbers="decimal"
         data-readme-title="Lab 1: Intro to ROS 2"
         data-readme-url="https://raw.githubusercontent.com/f1tenth/f1tenth_lab1_template/24f7320ebf1b9a325a2039d4208204da4454d1ab/README.md"
         data-readme-page="https://github.com/f1tenth/f1tenth_lab1_template/blob/24f7320ebf1b9a325a2039d4208204da4454d1ab/README.md">
      <p class="lab-readme-status" role="status">Loading the Lab 1 instructions...</p>
    </div>

    <noscript>
      <p>JavaScript is required to load the instructions.
      <a href="https://github.com/f1tenth/f1tenth_lab1_template/blob/24f7320ebf1b9a325a2039d4208204da4454d1ab/README.md">Read Lab 1 on GitHub</a>.</p>
    </noscript>

    <template data-readme-after-section="21-getting-ready-native-ubuntu">
      <figure class="lab-readme-figure">
        <a href="../../_static/Media/Lab1/lab1-create-workspace.png" target="_blank" rel="noopener"
           aria-label="Open the full-size workspace screenshot in a new tab">
          <img src="../../_static/Media/Lab1/lab1-create-workspace.png"
               width="486" height="93" loading="lazy" decoding="async"
               alt="Terminal creating ~/lab1_ws/src and running colcon build with zero packages finished.">
        </a>
        <figcaption>Empty workspace checkpoint: <code>0 packages finished</code> is expected
        before you add <code>lab1_pkg</code>.</figcaption>
      </figure>
    </template>

    <template data-readme-after-section="4-creating-a-package">
      <figure class="lab-readme-figure">
        <a href="../../_static/Media/Lab1/lab1-package-build-success.png" target="_blank" rel="noopener"
           aria-label="Open the full-size package build screenshot in a new tab">
          <img src="../../_static/Media/Lab1/lab1-package-build-success.png"
               width="708" height="110" loading="lazy" decoding="async"
               alt="Colcon builds lab1_pkg successfully and reports one package finished.">
        </a>
        <figcaption>Package checkpoint: <code>lab1_pkg</code> builds successfully,
        and the summary reports one package finished.</figcaption>
      </figure>
    </template>

    <template data-readme-after-section="5-creating-nodes-with-publishers-and-subscribers">
      <figure class="lab-readme-figure">
        <a href="../../_static/Media/Lab1/lab1-talker-relay-expected-output.png" target="_blank" rel="noopener"
           aria-label="Open the full-size talker and relay output screenshot in a new tab">
          <img src="../../_static/Media/Lab1/lab1-talker-relay-expected-output.png"
               width="675" height="651" loading="lazy" decoding="async"
               alt="Topic echoes show /drive speed 1.0 and steering 0.2, and /drive_relay speed 3.0 and steering approximately 0.6.">
        </a>
        <figcaption>Expected relay behavior: speed changes from 1 to 3 and steering
        from 0.2 to approximately 0.6, matching the required multiply-by-three operation.</figcaption>
      </figure>
    </template>

    <template data-readme-after-section="6-creating-a-launch-file-and-a-parameter-file">
      <figure class="lab-readme-figure">
        <a href="../../_static/Media/Lab1/lab1-launch-talker-and-relay.png" target="_blank" rel="noopener"
           aria-label="Open the full-size launch screenshot in a new tab">
          <img src="../../_static/Media/Lab1/lab1-launch-talker-and-relay.png"
               width="1138" height="92" loading="lazy" decoding="async"
               alt="ros2 launch lab1_pkg lab1_launch.py reports process started for both relay and talker.">
        </a>
        <figcaption>Launch checkpoint: both the <code>relay</code> and <code>talker</code>
        process-start messages appear when the launch file starts.</figcaption>
      </figure>
    </template>

    <template data-readme-after-section="7-ros-2-commands">
      <figure class="lab-readme-figure">
        <a href="../../_static/Media/Lab1/lab1-node-connections.png" target="_blank" rel="noopener"
           aria-label="Open the full-size node connections screenshot in a new tab">
          <img src="../../_static/Media/Lab1/lab1-node-connections.png"
               width="740" height="584" loading="lazy" decoding="async"
               alt="Node info lists talker as a /drive publisher and relay as a /drive subscriber and /drive_relay publisher.">
        </a>
        <figcaption>Connections checkpoint: <code>talker</code> publishes <code>/drive</code>;
        <code>relay</code> subscribes to <code>/drive</code> and publishes <code>/drive_relay</code>.</figcaption>
      </figure>
    </template>

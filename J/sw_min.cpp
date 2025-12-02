#include <bits/stdc++.h>

int main() {
    int n, k;
    std::cin >> n >> k;
    std::vector<int> arr(n);
    for (auto &x : arr) {
        std::cin >> x;
    }

    std::vector<int> res;
    std::deque<int> dq;

    for (int i = 0; i < n; i++) {
        if (!dq.empty() and dq.front() <= i - k) {
            dq.pop_front();
        }
        while (!dq.empty() and arr[dq.back()] >= arr[i]) {
            dq.pop_back();
        }
        dq.emplace_back(i);
        if (i >= k - 1) {
            res.push_back(arr[dq.front()]);
        }
    }

    for (int i = 0; i <= n - k; i++) {
        std::cout << res[i] << " \n"[i == n - k];
    }
    
}
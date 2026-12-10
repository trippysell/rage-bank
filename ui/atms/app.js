const accountSelect = document.querySelector('#account-type')
const accountBalance = document.querySelector('.account_balance')
const historyList = document.querySelector('.history_list')

const operationButtons = document.querySelectorAll('[data-operation]')
const operationPanel = document.querySelector('#operation-panel')
const operationTitle = document.querySelector('#operation-title')
const operationForm = document.querySelector('#operation-form')
const cancelButton = document.querySelector('#operation-cancel')

const operationAmount = document.querySelector('#operation-amount')
const operationMessage = document.querySelector('#operation-message')
let selectedOperation = null

const recipientField = document.querySelector('#recipient-field')
const recipientSelect = document.querySelector('#recipient-account')
const atm = document.querySelector('.atm')
const closeButton = document.querySelector('.atm_close')
const mockBankApi = window.mockBankApi

async function renderSelectedAccount() {
    const account = await mockBankApi.getAccount(accountSelect.value)

    if(!account){
        accountBalance.textContent = 'Баланс недоступен'
        historyList.replaceChildren()
        return
    }

    accountBalance.textContent = `₽ ${account.balance.toLocaleString('ru-RU')}`
    historyList.replaceChildren()

    if(account.history.length === 0) {
        const emptyMessage = document.createElement('li')
        emptyMessage.className = 'history_empty'
        emptyMessage.textContent = 'Операций пока нет'
        historyList.append(emptyMessage)
        return
    }

    for (const transaction of account.history) {
        const item = document.createElement('li')
        item.className = 'history_item'
        item.textContent = 
            `${transaction.title}: ₽${transaction.amount.toLocaleString('ru-RU')}`
        historyList.append(item)
    }

}

const operationTitles = {
    deposit: 'Пополнение',
    withdraw: 'Снятие',
    transfer: 'Перевод',
}

function showOperationSuccess(message) {
    operationMessage.textContent = message
    operationMessage.classList.add('operation_message_success')
    operationMessage.hidden = false 
    operationForm.hidden = true
}

function showOperationError(err) {
    operationMessage.textContent = err.message
    operationMessage.classList.remove('operation_message_success')
    operationMessage.hidden = false
}

operationButtons.forEach((button) => {
    button.addEventListener('click', () => {
        selectedOperation = button.dataset.operation
        recipientField.hidden = selectedOperation !== 'transfer'
        operationTitle.textContent = operationTitles[selectedOperation]
        operationMessage.hidden = true
        operationForm.reset()
        if(selectedOperation === 'transfer') {
            recipientSelect.value = accountSelect.value === 'main' ? 'savings' : 'main'
        }
        operationPanel.hidden = false
        operationMessage.classList.remove('operation_message_success')
        operationForm.hidden = false
    })
})

cancelButton.addEventListener('click', () => {
    operationForm.hidden = false 
    operationMessage.hidden = true
    operationMessage.classList.remove('operation_message_success')
    operationPanel.hidden = true
    operationForm.reset()
})

closeButton.addEventListener('click', () => {
    atm.hidden = true
})

document.addEventListener('keydown', (event) => {
    if(event.key !== 'Escape') {
        return
    }

    if(!operationPanel.hidden) {
        operationPanel.hidden = true
        operationForm.hidden = false
        operationForm.reset()
        operationMessage.hidden = true
        operationMessage.classList.remove('operation_message_success')
        return
    }
    atm.hidden = true
})

operationForm.addEventListener('submit',  async (event) => {
    event.preventDefault()

    const amount = operationAmount.valueAsNumber 

    if(!Number.isSafeInteger(amount) || amount <= 0) {
        operationMessage.textContent = 'Введи положительную целую сумму'
        operationMessage.hidden = false
        return
    }

    if(selectedOperation === 'transfer') {
        try { 
           await mockBankApi.transfer(
                accountSelect.value,
                recipientSelect.value,
                amount
            )
        } catch (err) {
            showOperationError(err)
            return
        }
        renderSelectedAccount()
        showOperationSuccess('Перевод выполнен')
        return
    }

    if(selectedOperation === 'withdraw') {
        try { 
           await mockBankApi.withdraw(
               accountSelect.value,
               amount
            )
        } catch (err) {
            showOperationError(err)
            return
        }
        renderSelectedAccount()
        showOperationSuccess('Снятие выполнено')
        return
    }

   if(selectedOperation === 'deposit') {
    try{
        await mockBankApi.deposit(
            accountSelect.value, 
            amount
        )
    } catch (err) {
        showOperationError(err)
        return
    }
    renderSelectedAccount()
    showOperationSuccess('Пополнение выполнено')
    return
   }
})

accountSelect.addEventListener('change', renderSelectedAccount)

renderSelectedAccount()